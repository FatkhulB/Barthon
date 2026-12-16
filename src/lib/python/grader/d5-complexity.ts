import type {
  CodeShape,
  DatasetSpec,
  Diagnostic,
  DimensionResult,
  GradeAttemptInput,
  GradingSpec,
  PythonEngine,
} from "../types";

function buildScaledSetup(dataset: DatasetSpec, setupTemplate?: string): string {
  if (setupTemplate && setupTemplate.trim().length > 0) {
    return setupTemplate;
  }
  const tableNames = dataset.tables.map((t) => t.name);
  const varNames = dataset.variables.map((v) => v.name);
  return `
${dataset.setupCode}
_bt_g = globals()
for _bt_t in ${JSON.stringify(tableNames)}:
    if _bt_t in _bt_g and hasattr(_bt_g[_bt_t], "iloc") and len(_bt_g[_bt_t]) > 0:
        import pandas as _bt_pd
        _bt_df = _bt_g[_bt_t]
        _bt_reps = max(1, (n + len(_bt_df) - 1) // len(_bt_df))
        _bt_g[_bt_t] = _bt_pd.concat([_bt_df] * _bt_reps, ignore_index=True).iloc[:n].copy()
for _bt_v in ${JSON.stringify(varNames)}:
    if _bt_v in _bt_g and isinstance(_bt_g[_bt_v], list) and len(_bt_g[_bt_v]) > 0:
        _bt_lst = _bt_g[_bt_v]
        _bt_reps = max(1, (n + len(_bt_lst) - 1) // len(_bt_lst))
        _bt_g[_bt_v] = (_bt_lst * _bt_reps)[:n]
`;
}

async function measureOpCountsAcrossSizes(
  engine: PythonEngine,
  dataset: DatasetSpec,
  code: string,
  sizes: number[],
  setupTemplate?: string,
  callTemplate?: string,
): Promise<{ ok: true; counts: number[] } | { ok: false; hitStepLimit: boolean }> {
  const setupBody = buildScaledSetup(dataset, setupTemplate);
  const counts: number[] = [];
  for (const size of sizes) {
    const forked = await engine.fork();
    try {
      await forked.reset({
        ...dataset,
        setupCode: `n = ${size}\n${setupBody}`,
      });
      const mainRes = await forked.run(code, { countOps: true });
      if (!mainRes.ok) {
        return { ok: false, hitStepLimit: mainRes.error.code === "TIMEOUT" };
      }
      let ops = mainRes.opCount;
      if (callTemplate) {
        const callRes = await forked.run(callTemplate, { exprOnly: true, countOps: true });
        if (!callRes.ok) {
          return { ok: false, hitStepLimit: callRes.error.code === "TIMEOUT" };
        }
        ops += callRes.opCount;
      }
      counts.push(ops);
    } finally {
      await forked.dispose();
    }
  }
  return { ok: true, counts };
}

/**
 * D5: Evaluates vectorization rules (`.iterrows()`), op/time budgets, Big-O scaling, and Stage-3 hint cap.
 */
export async function gradeD5Complexity(args: {
  spec: GradingSpec;
  code: string;
  engine: PythonEngine;
  dataset: DatasetSpec;
  attempt: GradeAttemptInput;
  userShape: CodeShape;
  visiblePassed: boolean;
  refOpCount: number;
  userOpCount: number;
}): Promise<DimensionResult> {
  const { spec, code, engine, dataset, attempt, userShape, visiblePassed, refOpCount, userOpCount } = args;
  const diagnostics: Diagnostic[] = [];
  const budget = spec.complexityBudget;
  let failed = false;

  if (attempt.hintStage === 3) {
    failed = true;
    diagnostics.push({ code: "D5_STAGE3_HINT_CAP", severity: "info", params: { hintStage: 3 } });
  }

  if (spec.targetAttempts !== undefined && attempt.attempts > spec.targetAttempts) {
    diagnostics.push({
      code: "D5_ATTEMPTS_OVER_TARGET",
      severity: "info",
      params: { attempts: attempt.attempts, targetAttempts: spec.targetAttempts },
    });
  }

  if (!userShape.parseFailed && budget?.forbidIterrows && userShape.usesIterrows) {
    failed = true;
    diagnostics.push({ code: "D5_FORBID_ITERROWS", severity: "warn", params: {} });
  }

  if (!visiblePassed || userShape.parseFailed) {
    failed = true;
    diagnostics.push({ code: "D5_METRICS_UNAVAILABLE", severity: "info", params: {} });
    return { passed: !failed, diagnostics };
  }

  if (budget?.maxOpCount !== undefined && userOpCount > budget.maxOpCount) {
    failed = true;
    diagnostics.push({
      code: "D5_OP_BUDGET_EXCEEDED",
      severity: "warn",
      params: { userOpCount, maxOpCount: budget.maxOpCount },
    });
  }

  if (budget?.maxRatioVsRef !== undefined && refOpCount > 0 && userOpCount > refOpCount * budget.maxRatioVsRef) {
    failed = true;
    diagnostics.push({
      code: "D5_OP_BUDGET_EXCEEDED",
      severity: "warn",
      params: {
        userOpCount,
        refOpCount,
        ratio: Number((userOpCount / refOpCount).toFixed(2)),
        maxRatioVsRef: budget.maxRatioVsRef,
      },
    });
  }

  if (budget?.scalingSizes && budget.scalingSizes.length >= 2) {
    const sizes = [...budget.scalingSizes].sort((a, b) => a - b);
    const sizeRatio = sizes[sizes.length - 1] / Math.max(sizes[0], 1);
    const maxGrowth = budget.maxGrowthRatio ?? sizeRatio * 2.5;
    const callExpr = budget.scalingCallTemplate;

    const opMeasure = await measureOpCountsAcrossSizes(
      engine,
      dataset,
      code,
      sizes,
      budget.scalingSetupTemplate,
      callExpr,
    );

    if (!opMeasure.ok) {
      failed = true;
      diagnostics.push({
        code: "D5_COMPLEXITY_GROWTH_EXCEEDED",
        severity: "warn",
        params: { reason: opMeasure.hitStepLimit ? "STEP_LIMIT" : "RUNTIME" },
      });
    } else {
      const firstOps = Math.max(opMeasure.counts[0], 1);
      const lastOps = opMeasure.counts[opMeasure.counts.length - 1];
      const opGrowth = lastOps / firstOps;
      if (opGrowth > maxGrowth) {
        failed = true;
        diagnostics.push({
          code: "D5_COMPLEXITY_GROWTH_EXCEEDED",
          severity: "warn",
          params: {
            growthRatio: Number(opGrowth.toFixed(2)),
            maxGrowthRatio: maxGrowth,
          },
        });
      } else {
        const setupBody = buildScaledSetup(dataset, budget.scalingSetupTemplate);
        const refBenchSnippet = callExpr ? `${spec.referenceCode}\n${callExpr}` : spec.referenceCode;
        const userBenchSnippet = callExpr ? `${code}\n${callExpr}` : code;
        const bench = await engine.benchmark(setupBody, refBenchSnippet, userBenchSnippet, sizes);
        if (bench.ok && bench.points.length >= 2) {
          const p0 = bench.points[0];
          const pLast = bench.points[bench.points.length - 1];
          if (pLast.fastMs > 5 && p0.fastMs > 0.05) {
            const timeGrowth = pLast.fastMs / p0.fastMs;
            const refVsUser = pLast.fastMs / Math.max(pLast.slowMs, 0.1);
            if (timeGrowth > maxGrowth && refVsUser > (budget.maxRatioVsRef ?? 2.5)) {
              failed = true;
              diagnostics.push({
                code: "D5_COMPLEXITY_GROWTH_EXCEEDED",
                severity: "warn",
                params: {
                  growthRatio: Number(timeGrowth.toFixed(2)),
                  maxGrowthRatio: maxGrowth,
                },
              });
            }
          }
        }
      }
    }
  }

  return { passed: !failed, diagnostics };
}
