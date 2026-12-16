import { captureHeapGraph } from "./heap-graph";
import { assertPyIdent, toPyLiteral } from "./py-codegen";
import type {
  BenchmarkPoint,
  HeapAliasGroup,
  HeapFrame,
  HeapObjectNode,
  PythonEngine,
  RunErrorDetail,
  XRayStep,
} from "./types";
import { buildExecutionXRay, type XRayOptions } from "./xray";

export type HeapLabResult =
  | {
      ok: true;
      frames: HeapFrame[];
      objects: HeapObjectNode[];
      aliases: HeapAliasGroup[];
      hasDirectAlias: boolean;
      hasNestedAlias: boolean;
    }
  | {
      ok: false;
      error: RunErrorDetail;
    };

export type StepDebuggerResult =
  | {
      ok: true;
      steps: XRayStep[];
      truncated: boolean;
      limitReason?: "STEP_LIMIT";
      exceptionLines: number[];
    }
  | {
      ok: false;
      steps: XRayStep[];
      error: RunErrorDetail;
      exceptionLine: number | null;
    };

export type ComplexityComparisonResult =
  | {
      ok: true;
      points: BenchmarkPoint[];
      sizeRatio: number;
      slowGrowthRatio: number;
      fastGrowthRatio: number;
      superLinearFactor: number;
      isSlowSuperLinear: boolean;
      maxSpeedup: number;
      lastPointSpeedup: number;
    }
  | {
      ok: false;
      error: RunErrorDetail;
    };

export interface SensitivityGridConfig {
  rowParam: string;
  colParam: string;
  rowValues: number[];
  colValues: number[];
  formulaExpr: string;
  constants?: Record<string, number>;
}

export interface SensitivityGridCell {
  row: number;
  col: number;
  value: number | null;
}

export type SensitivityGridResult =
  | {
      ok: true;
      rowParam: string;
      colParam: string;
      rowValues: number[];
      colValues: number[];
      matrix: Array<Array<number | null>>;
      cells: SensitivityGridCell[];
      min: number | null;
      max: number | null;
      code: string;
    }
  | {
      ok: false;
      error: RunErrorDetail;
      code: string;
    };

/**
 * Runs the Memory & Mutability Heap Lab via `captureHeapGraph` inside an isolated sandbox clone.
 */
export async function runHeapLab(
  engine: PythonEngine,
  code: string,
): Promise<HeapLabResult> {
  const snap = await captureHeapGraph(engine, code);
  if (!snap.ok) {
    return snap;
  }
  return {
    ok: true,
    frames: snap.frames,
    objects: snap.objects,
    aliases: snap.aliases,
    hasDirectAlias: snap.aliases.some((a) => a.kind === "direct"),
    hasNestedAlias: snap.aliases.some((a) => a.kind === "nested"),
  };
}

/**
 * Runs the `sys.settrace` Step Debugger via `buildExecutionXRay`, capturing
 * both caught exception trace lines and uncaught exception line locations.
 */
export async function runStepDebugger(
  engine: PythonEngine,
  code: string,
  opts?: XRayOptions,
): Promise<StepDebuggerResult> {
  const xray = await buildExecutionXRay(engine, code, opts);
  if (!xray.ok) {
    return {
      ok: false,
      steps: [],
      error: xray.error,
      exceptionLine: xray.error.lineno ?? null,
    };
  }
  const exceptionLines = xray.steps
    .filter((s) => s.event === "exception")
    .map((s) => s.line);

  return {
    ok: true,
    steps: xray.steps,
    truncated: xray.truncated,
    ...(xray.limitReason ? { limitReason: xray.limitReason } : {}),
    exceptionLines,
  };
}

/**
 * Benchmarks `slowCode` vs `fastCode` across `sizes` via `engine.benchmark`
 * and computes scaling growth metrics to detect super-linear (`O(n^2)`) behavior.
 */
export async function runComplexityComparison(
  engine: PythonEngine,
  setup: string,
  slowCode: string,
  fastCode: string,
  sizes: number[],
): Promise<ComplexityComparisonResult> {
  const res = await engine.benchmark(setup, slowCode, fastCode, sizes);
  if (!res.ok) {
    return res;
  }

  const points = res.points;
  if (points.length === 0) {
    return {
      ok: true,
      points: [],
      sizeRatio: 1,
      slowGrowthRatio: 1,
      fastGrowthRatio: 1,
      superLinearFactor: 1,
      isSlowSuperLinear: false,
      maxSpeedup: 1,
      lastPointSpeedup: 1,
    };
  }

  const first = points[0];
  const last = points[points.length - 1];
  const sizeRatio = first.size > 0 ? last.size / first.size : 1;
  const slowGrowthRatio = last.slowMs / Math.max(first.slowMs, 0.001);
  const fastGrowthRatio = last.fastMs / Math.max(first.fastMs, 0.001);
  const superLinearFactor = slowGrowthRatio / Math.max(1, sizeRatio);
  const isSlowSuperLinear =
    points.length >= 2 && slowGrowthRatio > sizeRatio * 1.5;
  const maxSpeedup = Math.max(...points.map((p) => p.speedup));
  const lastPointSpeedup = last.speedup;

  return {
    ok: true,
    points,
    sizeRatio,
    slowGrowthRatio,
    fastGrowthRatio,
    superLinearFactor,
    isSlowSuperLinear,
    maxSpeedup,
    lastPointSpeedup,
  };
}

/**
 * Evaluates a 2D financial/what-if sensitivity matrix using `numpy.meshgrid`
 * inside an isolated `PythonEngine` execution.
 */
export async function buildSensitivityGrid(
  engine: PythonEngine,
  cfg: SensitivityGridConfig,
): Promise<SensitivityGridResult> {
  const rowIdent = assertPyIdent(cfg.rowParam, "rowParam");
  const colIdent = assertPyIdent(cfg.colParam, "colParam");
  if (rowIdent === colIdent) {
    return {
      ok: false,
      code: "",
      error: {
        code: "RUNTIME",
        type: "ValueError",
        message: "DUPLICATE_AXIS_PARAM",
      },
    };
  }

  const constLines: string[] = [];
  for (const [k, v] of Object.entries(cfg.constants ?? {})) {
    const keyIdent = assertPyIdent(k, "constant");
    constLines.push(`${keyIdent} = ${toPyLiteral(v)}`);
  }

  const expr = cfg.formulaExpr.trim();
  if (!expr || expr.includes("\n") || expr.includes(";")) {
    return {
      ok: false,
      code: "",
      error: {
        code: "SYNTAX",
        type: "SyntaxError",
        message: "INVALID_FORMULA_EXPR",
      },
    };
  }

  const code = [
    "import numpy as np",
    `_row_vals = np.array(${toPyLiteral(cfg.rowValues)}, dtype=float)`,
    `_col_vals = np.array(${toPyLiteral(cfg.colValues)}, dtype=float)`,
    `${rowIdent}, ${colIdent} = np.meshgrid(_row_vals, _col_vals, indexing="ij")`,
    ...constLines,
    `_grid = np.asarray(${expr}, dtype=float)`,
    `_safe_matrix = [[(None if not np.isfinite(float(v)) else round(float(v), 6)) for v in row] for row in _grid]`,
    `_finite = _grid[np.isfinite(_grid)]`,
    `{"matrix": _safe_matrix, "min": (float(np.min(_finite)) if _finite.size > 0 else None), "max": (float(np.max(_finite)) if _finite.size > 0 else None)}`,
  ].join("\n");

  const runRes = await engine.run(code, { exprOnly: true });
  if (!runRes.ok) {
    return { ok: false, error: runRes.error, code };
  }
  if (!runRes.valueJson) {
    return {
      ok: false,
      code,
      error: {
        code: "RUNTIME",
        type: "ValueError",
        message: "EMPTY_GRID_RESULT",
      },
    };
  }

  const parsed = JSON.parse(runRes.valueJson) as {
    matrix: Array<Array<number | null>>;
    min: number | null;
    max: number | null;
  };
  const cells: SensitivityGridCell[] = [];
  cfg.rowValues.forEach((rowVal, rIdx) => {
    const rowArr = parsed.matrix[rIdx] ?? [];
    cfg.colValues.forEach((colVal, cIdx) => {
      const rawCell = rowArr[cIdx];
      cells.push({
        row: rowVal,
        col: colVal,
        value: rawCell === null || rawCell === undefined ? null : Number(rawCell),
      });
    });
  });

  return {
    ok: true,
    rowParam: rowIdent,
    colParam: colIdent,
    rowValues: [...cfg.rowValues],
    colValues: [...cfg.colValues],
    matrix: parsed.matrix,
    cells,
    min: parsed.min,
    max: parsed.max,
    code,
  };
}
