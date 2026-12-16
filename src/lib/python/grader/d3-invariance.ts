import { buildSeedMutations } from "../seeded-mutation";
import type {
  CodeShape,
  DatasetSpec,
  Diagnostic,
  DimensionResult,
  GradingSpec,
  PythonEngine,
} from "../types";
import { compareTargetOutcomes } from "./d1-equivalence";
import { runInForkWithTarget } from "./fork-eval";

const PY_DEEP_EQ_HELPER = `
def _bt_deep_eq(a, b):
    import math as _bt_m
    if hasattr(a, "equals") and hasattr(a, "columns"):
        try:
            return bool(a.equals(b))
        except Exception:
            return False
    if type(a) is not type(b):
        if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool) and not isinstance(b, bool):
            if _bt_m.isnan(a) and _bt_m.isnan(b):
                return True
            return abs(a - b) <= max(1e-6, abs(b) * 1e-6)
        return False
    if isinstance(a, float):
        if _bt_m.isnan(a) and _bt_m.isnan(b):
            return True
        return abs(a - b) <= max(1e-6, abs(b) * 1e-6)
    if isinstance(a, (list, tuple)):
        return len(a) == len(b) and all(_bt_deep_eq(x, y) for x, y in zip(a, b))
    if isinstance(a, dict):
        return set(a.keys()) == set(b.keys()) and all(_bt_deep_eq(a[k], b[k]) for k in a)
    return a == b
`;

async function checkCallableInputPreservation(
  engine: PythonEngine,
  code: string,
  fnName: string,
  testCalls: unknown[][],
): Promise<Diagnostic | null> {
  const forked = await engine.fork();
  try {
    const runRes = await forked.run(code, { countOps: false });
    if (!runRes.ok) return null;

    const checkScript = `
import copy as _bt_copy
import json as _bt_json
${PY_DEEP_EQ_HELPER}
_bt_mutated_idx = -1
for _bt_idx, _bt_raw in enumerate(_bt_json.loads(${JSON.stringify(JSON.stringify(testCalls))})):
    _bt_orig = _bt_copy.deepcopy(_bt_raw)
    ${fnName}(*_bt_raw)
    if not _bt_deep_eq(_bt_orig, _bt_raw):
        _bt_mutated_idx = _bt_idx
        break
_bt_mutated_idx
`;
    const checkRes = await forked.run(checkScript, { exprOnly: true, countOps: false });
    if (checkRes.ok && checkRes.valueJson !== null) {
      const idx = JSON.parse(checkRes.valueJson) as number;
      if (idx >= 0) {
        return {
          code: "D3_INPUT_MUTATED",
          severity: "error",
          params: { target: "argument", callIndex: idx },
        };
      }
    }
    return null;
  } finally {
    await forked.dispose();
  }
}

async function checkDatasetInputPreservation(
  engine: PythonEngine,
  dataset: DatasetSpec,
  code: string,
): Promise<Diagnostic | null> {
  const watchNames = Array.from(
    new Set([
      ...dataset.tables.map((t) => t.name),
      ...dataset.variables.map((v) => v.name),
    ]),
  );
  if (watchNames.length === 0) return null;

  const forked = await engine.fork();
  try {
    const snapshotScript = `
import copy as _bt_copy
_bt_orig_refs = {}
_bt_orig_snaps = {}
for _bt_nm in ${JSON.stringify(watchNames)}:
    if _bt_nm in globals():
        _bt_obj = globals()[_bt_nm]
        if isinstance(_bt_obj, (list, dict, set)) or (hasattr(_bt_obj, "iloc") and hasattr(_bt_obj, "columns")):
            _bt_orig_refs[_bt_nm] = _bt_obj
            _bt_orig_snaps[_bt_nm] = _bt_copy.deepcopy(_bt_obj)
`;
    await forked.run(snapshotScript, { countOps: false });
    const runRes = await forked.run(code, { countOps: false });
    if (!runRes.ok) return null;

    const verifyScript = `
${PY_DEEP_EQ_HELPER}
_bt_mutated_name = ""
for _bt_nm, _bt_ref in _bt_orig_refs.items():
    if not _bt_deep_eq(_bt_ref, _bt_orig_snaps[_bt_nm]):
        _bt_mutated_name = _bt_nm
        break
_bt_mutated_name
`;
    const verifyRes = await forked.run(verifyScript, { exprOnly: true, countOps: false });
    if (verifyRes.ok && verifyRes.valueJson !== null) {
      const mutatedName = JSON.parse(verifyRes.valueJson) as string;
      if (mutatedName) {
        return {
          code: "D3_INPUT_MUTATED",
          severity: "error",
          params: { target: mutatedName },
        };
      }
    }
    return null;
  } finally {
    await forked.dispose();
  }
}

/**
 * D3: Verifies input-order / fan-out invariance and non-mutation of caller inputs.
 */
export async function gradeD3Invariance(args: {
  spec: GradingSpec;
  code: string;
  engine: PythonEngine;
  dataset: DatasetSpec;
  seed: string;
  userShape: CodeShape;
}): Promise<DimensionResult> {
  const { spec, code, engine, dataset, seed, userShape } = args;
  const diagnostics: Diagnostic[] = [];

  if (userShape.parseFailed) {
    diagnostics.push({ code: "D3_SKIPPED_SYNTAX_ERROR", severity: "error", params: {} });
    return { passed: false, diagnostics };
  }

  const hasStateChecks = Boolean(spec.stateChecks && spec.stateChecks.length > 0);
  const shouldPreserve = spec.mustPreserveInputs ?? !hasStateChecks;

  if (shouldPreserve) {
    const mutDiag =
      spec.checkTarget.kind === "callable"
        ? await checkCallableInputPreservation(
            engine,
            code,
            spec.checkTarget.name,
            spec.checkTarget.testCalls,
          )
        : await checkDatasetInputPreservation(engine, dataset, code);
    if (mutDiag) diagnostics.push(mutDiag);
  }

  const hasDatasetData = dataset.tables.length > 0 || dataset.variables.length > 0;
  const invKinds = spec.invarianceSeeds ?? (spec.checkTarget.kind === "callable" ? [] : ["shuffle_order", "fanout"]);

  if (hasDatasetData && invKinds.length > 0) {
    const mutations = buildSeedMutations(dataset, invKinds, `${seed}:d3`);
    for (const mutation of mutations) {
      if (!mutation.setupCode.trim()) continue;
      const refRun = await runInForkWithTarget(engine, dataset, spec.referenceCode, spec.checkTarget, mutation, spec.stateChecks);
      const userRun = await runInForkWithTarget(engine, dataset, code, spec.checkTarget, mutation, spec.stateChecks);

      if (!refRun.runRes.ok || !refRun.targetRes?.ok) {
        diagnostics.push({ code: "D3_REFERENCE_ERROR", severity: "error", params: { seedKind: mutation.kind } });
        continue;
      }

      const failCode =
        mutation.kind === "shuffle_order" ? "D3_ORDER_NOT_INVARIANT" : "D3_FANOUT_NOT_INVARIANT";

      if (!userRun.runRes.ok || !userRun.targetRes?.ok) {
        diagnostics.push({ code: failCode, severity: "error", params: { seedKind: mutation.kind, reason: "RUNTIME" } });
        continue;
      }

      const cmp = compareTargetOutcomes(refRun, userRun, spec.checkTarget, spec.expectedOrderMatters);
      if (!cmp.ok) {
        diagnostics.push({ code: failCode, severity: "error", params: { seedKind: mutation.kind, reason: cmp.code } });
      }
    }
  }

  return { passed: diagnostics.length === 0, diagnostics };
}
