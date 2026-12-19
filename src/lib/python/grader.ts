import { gradeD1Equivalence } from "./grader/d1-equivalence";
import { gradeD2Structure } from "./grader/d2-structure";
import { gradeD3Invariance } from "./grader/d3-invariance";
import { gradeD4Pythonic } from "./grader/d4-pythonic";
import { gradeD5Complexity } from "./grader/d5-complexity";
import type {
  Diagnostic,
  DimensionResult,
  GradeContext,
  GradeDimensionId,
  GradeReport,
  GradingSpec,
} from "./types";

function computeStars(
  dims: Record<GradeDimensionId, DimensionResult>,
  hintStage: 0 | 1 | 2 | 3,
): 0 | 1 | 2 | 3 {
  if (!dims.D1.passed) return 0;
  if (!dims.D2.passed || !dims.D3.passed) return 1;
  if (!dims.D4.passed || !dims.D5.passed || hintStage >= 3) return 2;
  return 3;
}

function computeEfficiencyScore(
  stars: 0 | 1 | 2 | 3,
  dims: Record<GradeDimensionId, DimensionResult>,
  spec: GradingSpec,
  ctx: GradeContext,
): number {
  const hintBonus =
    ctx.attempt.hintStage === 0
      ? 5
      : ctx.attempt.hintStage === 1
        ? 3
        : ctx.attempt.hintStage === 2
          ? 1
          : 0;
  const hygieneBonus = dims.D4.passed ? 5 : 0;
  const attemptPenalty =
    spec.targetAttempts !== undefined && ctx.attempt.attempts > spec.targetAttempts
      ? Math.min(5, ctx.attempt.attempts - spec.targetAttempts)
      : 0;

  const raw = stars * 30 + hygieneBonus + hintBonus - attemptPenalty;
  return Math.max(0, Math.min(100, raw));
}

function buildEarlyFailureReport(
  code: string,
  params: Record<string, string | number | boolean>,
): GradeReport {
  const errDiag: Diagnostic = { code, severity: "error", params };
  const failDim: DimensionResult = { passed: false, diagnostics: [] };
  const dims: Record<GradeDimensionId, DimensionResult> = {
    D1: { passed: false, diagnostics: [errDiag] },
    D2: { ...failDim },
    D3: { ...failDim },
    D4: { ...failDim },
    D5: { ...failDim },
  };
  return {
    stars: 0,
    dims,
    diagnostics: [errDiag],
    efficiencyScore: 0,
  };
}

/**
 * Evaluates a Python submission across Dimensions D1-D5 using isolated `fork()` instances.
 */
export async function gradeSubmission(
  spec: GradingSpec,
  code: string,
  ctx: GradeContext,
): Promise<GradeReport> {
  if (code.trim().length === 0) {
    return buildEarlyFailureReport("D1_EMPTY_CODE", {});
  }

  const [refAnalysis, userAnalysis] = await Promise.all([
    ctx.engine.analyze(spec.referenceCode),
    ctx.engine.analyze(code),
  ]);

  if (!userAnalysis.allowed) {
    return buildEarlyFailureReport("D1_BLOCKED", {
      reason: userAnalysis.reason ?? "BLOCKED",
    });
  }

  const refShape = refAnalysis.shape;
  const userShape = userAnalysis.shape;

  const d1Result = await gradeD1Equivalence({
    spec,
    code,
    engine: ctx.engine,
    dataset: ctx.dataset,
    seed: ctx.seed,
  });

  const d2 = gradeD2Structure({
    spec,
    code,
    dataset: ctx.dataset,
    refShape,
    userShape,
  });

  const d3 = await gradeD3Invariance({
    spec,
    code,
    engine: ctx.engine,
    dataset: ctx.dataset,
    seed: ctx.seed,
    userShape,
  });

  const d4 = gradeD4Pythonic({
    spec,
    refShape,
    userShape,
  });

  const d5 = await gradeD5Complexity({
    spec,
    code,
    engine: ctx.engine,
    dataset: ctx.dataset,
    attempt: ctx.attempt,
    userShape,
    visiblePassed: d1Result.visiblePassed,
    refOpCount: d1Result.refOpCount,
    userOpCount: d1Result.userOpCount,
  });

  const d1: DimensionResult = {
    passed: d1Result.passed,
    diagnostics: d1Result.diagnostics,
  };

  const dims: Record<GradeDimensionId, DimensionResult> = {
    D1: d1,
    D2: d2,
    D3: d3,
    D4: d4,
    D5: d5,
  };

  const stars = computeStars(dims, ctx.attempt.hintStage);
  const diagnostics: Diagnostic[] = [
    ...d1.diagnostics,
    ...d2.diagnostics,
    ...d3.diagnostics,
    ...d4.diagnostics,
    ...d5.diagnostics,
  ];
  const efficiencyScore = computeEfficiencyScore(stars, dims, spec, ctx);

  return {
    stars,
    dims,
    diagnostics,
    efficiencyScore,
  };
}
