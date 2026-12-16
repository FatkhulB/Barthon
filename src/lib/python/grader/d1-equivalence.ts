import { buildSeedMutations } from "../seeded-mutation";
import type {
  CheckTarget,
  DataFramePreview,
  DatasetSpec,
  Diagnostic,
  DimensionResult,
  GradingSpec,
  PythonEngine,
  RunOk,
  RunResult,
} from "../types";
import {
  compareDataFrames,
  mapRunErrorDiagnostic,
  multisetEqual,
  parseRunOkValue,
  valuesEqual,
} from "./compare";
import { runInForkWithTarget, type TargetOutcome } from "./fork-eval";

export interface D1Outcome extends DimensionResult {
  visiblePassed: boolean;
  refOpCount: number;
  userOpCount: number;
  refDurationMs: number;
  userDurationMs: number;
}

function isDfPreview(v: unknown): v is DataFramePreview {
  return (
    typeof v === "object" &&
    v !== null &&
    Array.isArray((v as DataFramePreview).columns) &&
    Array.isArray((v as DataFramePreview).rows) &&
    typeof (v as DataFramePreview).dtypes === "object"
  );
}

function compareItem(
  expected: unknown,
  actual: unknown,
  orderMatters: boolean,
): { ok: true } | { ok: false; code: string; params: Record<string, string | number | boolean> } {
  if (isDfPreview(expected)) {
    return isDfPreview(actual)
      ? compareDataFrames(expected, actual, orderMatters)
      : { ok: false, code: "D1_TYPE_MISMATCH", params: { expected: "DataFrame" } };
  }
  if (!orderMatters && Array.isArray(expected) && Array.isArray(actual)) {
    const ok = multisetEqual(
      expected.map((x) => [x]),
      actual.map((x) => [x]),
    );
    return ok ? { ok: true } : { ok: false, code: "D1_VALUE_MISMATCH", params: {} };
  }
  return valuesEqual(expected, actual) ? { ok: true } : { ok: false, code: "D1_VALUE_MISMATCH", params: {} };
}

export function compareTargetOutcomes(
  refOut: TargetOutcome,
  userOut: TargetOutcome,
  target: CheckTarget,
  orderMatters: boolean,
): { ok: true } | { ok: false; code: string; params: Record<string, string | number | boolean> } {
  if (!refOut.runRes.ok || !refOut.targetRes?.ok) return { ok: false, code: "D1_REFERENCE_ERROR", params: {} };
  if (!userOut.runRes.ok || !userOut.targetRes?.ok) return { ok: false, code: "D1_RUNTIME_ERROR", params: {} };

  if (target.kind === "stdout") {
    const refText = refOut.runRes.stdout.replace(/\r\n/g, "\n").trimEnd();
    const userText = userOut.runRes.stdout.replace(/\r\n/g, "\n").trimEnd();
    const match = orderMatters
      ? refText === userText
      : valuesEqual(refText.split("\n").sort(), userText.split("\n").sort());
    return match ? { ok: true } : { ok: false, code: "D1_STDOUT_MISMATCH", params: {} };
  }

  const refTgt: RunOk = refOut.targetRes;
  const userTgt: RunOk = userOut.targetRes;

  if (target.kind === "dataframe" || refTgt.dataframe) {
    if (!refTgt.dataframe) return { ok: false, code: "D1_REFERENCE_ERROR", params: { reason: "NO_DATAFRAME" } };
    if (!userTgt.dataframe) return { ok: false, code: "D1_EXPECTED_DATAFRAME", params: { actualType: userTgt.valueType } };
    return compareDataFrames(refTgt.dataframe, userTgt.dataframe, orderMatters);
  }

  if (target.kind === "callable") {
    const refCalls = parseRunOkValue(refTgt);
    const userCalls = parseRunOkValue(userTgt);
    if (!Array.isArray(refCalls) || !Array.isArray(userCalls) || refCalls.length !== userCalls.length) {
      return { ok: false, code: "D1_CALLABLE_MISMATCH", params: {} };
    }
    for (let i = 0; i < refCalls.length; i++) {
      const cmp = compareItem(refCalls[i], userCalls[i], orderMatters);
      if (!cmp.ok) return { ok: false, code: cmp.code, params: { callIndex: i, ...cmp.params } };
    }
    return { ok: true };
  }

  if ((refTgt.valueType === "NoneType") !== (userTgt.valueType === "NoneType")) {
    return { ok: false, code: "D1_TYPE_MISMATCH", params: { expectedType: refTgt.valueType, actualType: userTgt.valueType } };
  }
  return compareItem(parseRunOkValue(refTgt), parseRunOkValue(userTgt), orderMatters);
}

function checkStateResults(
  spec: GradingSpec,
  refChecks: RunResult[] | undefined,
  userChecks: RunResult[] | undefined,
  isSeeded: boolean,
  seedKind?: string,
): Diagnostic | null {
  if (!spec.stateChecks?.length) return null;
  for (let i = 0; i < spec.stateChecks.length; i++) {
    const chk = spec.stateChecks[i];
    const orderMatters = chk.orderMatters ?? true;
    const rRes = refChecks?.[i];
    const uRes = userChecks?.[i];
    if (!rRes || !rRes.ok) {
      return { code: "D1_REFERENCE_ERROR", severity: "error", params: { checkIndex: i, ...(seedKind ? { seedKind } : {}) } };
    }
    if (!isSeeded && chk.expect !== undefined && !compareItem(chk.expect, parseRunOkValue(rRes), orderMatters).ok) {
      return { code: "D1_REFERENCE_ERROR", severity: "error", params: { checkIndex: i } };
    }
    if (!uRes || !uRes.ok) {
      return { code: isSeeded ? "D1_HIDDEN_SEED_FAILED" : "D1_STATE_CHECK_ERROR", severity: "error", params: { checkIndex: i, ...(seedKind ? { seedKind } : {}) } };
    }
    const expectedVal = !isSeeded && chk.expect !== undefined ? chk.expect : parseRunOkValue(rRes);
    if (!compareItem(expectedVal, parseRunOkValue(uRes), orderMatters).ok) {
      return { code: isSeeded ? "D1_HIDDEN_SEED_FAILED" : "D1_STATE_CHECK_MISMATCH", severity: "error", params: { checkIndex: i, ...(seedKind ? { seedKind } : {}) } };
    }
  }
  return null;
}

const opTotal = (out: TargetOutcome, target: CheckTarget): number =>
  (out.runRes.ok ? out.runRes.opCount : 0) + (target.kind === "callable" && out.targetRes?.ok ? out.targetRes.opCount : 0);

/**
 * D1: Evaluates equivalence across `variable`, `callable(testCalls)`, `stdout`, `dataframe`,
 * `return`, and `stateChecks` on visible and `spec.hiddenSeeds`.
 */
export async function gradeD1Equivalence(args: {
  spec: GradingSpec;
  code: string;
  engine: PythonEngine;
  dataset: DatasetSpec;
  seed: string;
}): Promise<D1Outcome> {
  const { spec, code, engine, dataset, seed } = args;
  const diagnostics: Diagnostic[] = [];
  const [refVisible, userVisible] = await Promise.all([
    runInForkWithTarget(engine, dataset, spec.referenceCode, spec.checkTarget, undefined, spec.stateChecks),
    runInForkWithTarget(engine, dataset, code, spec.checkTarget, undefined, spec.stateChecks),
  ]);

  const refOpCount = opTotal(refVisible, spec.checkTarget);
  const userOpCount = opTotal(userVisible, spec.checkTarget);
  const refDurationMs = refVisible.runRes.durationMs;
  const userDurationMs = userVisible.runRes.durationMs;
  const fail = (visiblePassed: boolean, diag: Diagnostic): D1Outcome => {
    diagnostics.push(diag);
    return { passed: false, visiblePassed, diagnostics, refOpCount, userOpCount, refDurationMs, userDurationMs };
  };

  if (!refVisible.runRes.ok || !refVisible.targetRes?.ok) return fail(false, { code: "D1_REFERENCE_ERROR", severity: "error", params: {} });
  if (!userVisible.runRes.ok) return fail(false, mapRunErrorDiagnostic(userVisible.runRes));
  if (!userVisible.targetRes?.ok) return fail(false, mapRunErrorDiagnostic(userVisible.targetRes as Extract<RunResult, { ok: false }>));

  const visCmp = compareTargetOutcomes(refVisible, userVisible, spec.checkTarget, spec.expectedOrderMatters);
  if (!visCmp.ok) return fail(false, { code: visCmp.code, severity: "error", params: visCmp.params });
  const stateErr = checkStateResults(spec, refVisible.stateChecks, userVisible.stateChecks, false);
  if (stateErr) return fail(false, stateErr);

  if (spec.hiddenSeeds.length > 0) {
    for (const mutation of buildSeedMutations(dataset, spec.hiddenSeeds, seed)) {
      const refSeeded = await runInForkWithTarget(engine, dataset, spec.referenceCode, spec.checkTarget, mutation, spec.stateChecks);
      const userSeeded = await runInForkWithTarget(engine, dataset, code, spec.checkTarget, mutation, spec.stateChecks);
      if (!refSeeded.runRes.ok || !refSeeded.targetRes?.ok) {
        return fail(true, { code: "D1_REFERENCE_ERROR", severity: "error", params: { seedKind: mutation.kind } });
      }
      if (!userSeeded.runRes.ok || !userSeeded.targetRes?.ok) {
        return fail(true, { code: "D1_HIDDEN_SEED_FAILED", severity: "error", params: { seedKind: mutation.kind, reason: "RUNTIME" } });
      }
      const seedCmp = compareTargetOutcomes(refSeeded, userSeeded, spec.checkTarget, spec.expectedOrderMatters);
      if (!seedCmp.ok) {
        return fail(true, { code: "D1_HIDDEN_SEED_FAILED", severity: "error", params: { seedKind: mutation.kind, reason: seedCmp.code, ...seedCmp.params } });
      }
      const seedStateErr = checkStateResults(spec, refSeeded.stateChecks, userSeeded.stateChecks, true, mutation.kind);
      if (seedStateErr) return fail(true, seedStateErr);
    }
  }

  return { passed: true, visiblePassed: true, diagnostics, refOpCount, userOpCount, refDurationMs, userDurationMs };
}
