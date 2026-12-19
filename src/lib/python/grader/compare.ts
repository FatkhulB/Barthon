import type {
  DataFramePreview,
  Diagnostic,
  RunErr,
  RunOk,
} from "../types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

export function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return a == null && b == null;

  if (typeof a === "number" && typeof b === "number") {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    const tol = Math.max(1e-6, Math.abs(b) * 1e-6);
    return Math.abs(a - b) <= tol;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!valuesEqual(a[i], b[i])) return false;
    }
    return true;
  }

  if (isPlainObject(a) && isPlainObject(b)) {
    const keysA = Object.keys(a).sort();
    const keysB = Object.keys(b).sort();
    if (keysA.length !== keysB.length) return false;
    for (let i = 0; i < keysA.length; i++) {
      if (keysA[i] !== keysB[i] || !valuesEqual(a[keysA[i]], b[keysB[i]])) {
        return false;
      }
    }
    return true;
  }

  return false;
}

function canonicalKey(v: unknown): string {
  if (v == null) return "null";
  if (typeof v === "number") {
    if (Number.isNaN(v)) return "n:NaN";
    if (Number.isInteger(v)) return `n:${v}`;
    return `f:${v.toPrecision(10)}`;
  }
  if (typeof v === "boolean") return `b:${v}`;
  if (typeof v === "string") return `s:${JSON.stringify(v)}`;
  if (Array.isArray(v)) return `[${v.map(canonicalKey).join(",")}]`;
  if (isPlainObject(v)) {
    const entries = Object.keys(v)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalKey(v[k])}`);
    return `{${entries.join(",")}}`;
  }
  return `x:${String(v)}`;
}

function tuplesEqual(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!valuesEqual(a[i], b[i])) return false;
  }
  return true;
}

export function multisetEqual(expected: unknown[][], actual: unknown[][]): boolean {
  if (expected.length !== actual.length) return false;
  if (expected.length === 0) return true;

  const expKeys = expected.map((r) => r.map(canonicalKey).join("|")).sort();
  const actKeys = actual.map((r) => r.map(canonicalKey).join("|")).sort();
  if (expKeys.every((k, i) => k === actKeys[i])) return true;

  const matched = new Array<boolean>(actual.length).fill(false);
  for (const expRow of expected) {
    let found = false;
    for (let j = 0; j < actual.length; j++) {
      if (!matched[j] && tuplesEqual(expRow, actual[j])) {
        matched[j] = true;
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

export function compareDataFrames(
  expected: DataFramePreview,
  actual: DataFramePreview,
  orderMatters: boolean,
): { ok: true } | { ok: false; code: string; params: Record<string, string | number | boolean> } {
  if (actual.columns.length !== expected.columns.length) {
    return {
      ok: false,
      code: "D1_DATAFRAME_COLUMN_COUNT_MISMATCH",
      params: { expectedCount: expected.columns.length, actualCount: actual.columns.length },
    };
  }

  const expSorted = [...expected.columns].sort();
  const actSorted = [...actual.columns].sort();
  if (expSorted.join("\0") !== actSorted.join("\0")) {
    return {
      ok: false,
      code: "D1_DATAFRAME_COLUMN_MISMATCH",
      params: { expectedColumns: expected.columns.join(","), actualColumns: actual.columns.join(",") },
    };
  }

  if (expected.columns.join("\0") !== actual.columns.join("\0")) {
    return {
      ok: false,
      code: "D1_DATAFRAME_COLUMN_ORDER_MISMATCH",
      params: { expectedColumns: expected.columns.join(","), actualColumns: actual.columns.join(",") },
    };
  }

  if (actual.rows.length !== expected.rows.length) {
    return {
      ok: false,
      code: "D1_DATAFRAME_ROW_COUNT_MISMATCH",
      params: { expectedRows: expected.rows.length, actualRows: actual.rows.length },
    };
  }

  const expTuples = expected.rows.map((r) => expected.columns.map((c) => r[c]));
  const actTuples = actual.rows.map((r) => actual.columns.map((c) => r[c]));

  if (orderMatters) {
    for (let i = 0; i < expTuples.length; i++) {
      if (!tuplesEqual(expTuples[i], actTuples[i])) {
        return {
          ok: false,
          code: multisetEqual(expTuples, actTuples) ? "D1_ORDER_MISMATCH" : "D1_ROW_VALUE_MISMATCH",
          params: { rowIndex: i },
        };
      }
    }
    return { ok: true };
  }

  if (!multisetEqual(expTuples, actTuples)) {
    return { ok: false, code: "D1_ROW_VALUE_MISMATCH", params: {} };
  }
  return { ok: true };
}

export function parseRunOkValue(res: RunOk): unknown {
  if (res.dataframe) return res.dataframe;
  if (res.valueJson === null) return null;
  try {
    return JSON.parse(res.valueJson);
  } catch {
    return res.valueJson;
  }
}

export function mapRunErrorDiagnostic(res: RunErr): Diagnostic {
  if (res.error.code === "TIMEOUT") {
    return { code: "D1_TIMEOUT", severity: "error", params: { durationMs: res.durationMs } };
  }
  if (res.error.code === "BLOCKED") {
    return { code: "D1_BLOCKED", severity: "error", params: { message: res.error.message } };
  }
  if (res.error.code === "SYNTAX") {
    return {
      code: "D1_SYNTAX_ERROR",
      severity: "error",
      params: {
        message: res.error.message,
        lineno: res.error.lineno ?? 0,
        colOffset: res.error.colOffset ?? 0,
      },
    };
  }
  return {
    code: "D1_RUNTIME_ERROR",
    severity: "error",
    params: {
      type: res.error.type,
      message: res.error.message,
      lineno: res.error.lineno ?? 0,
    },
  };
}
