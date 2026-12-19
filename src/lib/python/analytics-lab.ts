import { assertPyIdent, toPyLiteral, toPyStrList } from "./py-codegen";
import type { PythonEngine, RunResult } from "./types";

export type AnalyticsAggFn =
  | "sum"
  | "count"
  | "avg"
  | "min"
  | "max"
  | "count_distinct";

export type AnalyticsShowAs =
  | "pct_of_total"
  | "pct_of_row"
  | "running_total"
  | "rank";

export type AnalyticsFilterOp =
  | "="
  | "!="
  | "<>"
  | ">"
  | "<"
  | ">="
  | "<="
  | "in"
  | "contains"
  | "like"
  | "is_null"
  | "is_not_null";

export interface AnalyticsValueSpec {
  fn: AnalyticsAggFn;
  column: string;
  alias?: string;
  showAs?: AnalyticsShowAs;
}

export interface AnalyticsFilterSpec {
  column: string;
  op: AnalyticsFilterOp;
  value?: string | number | boolean | Array<string | number>;
}

export interface AnalyticsConfig {
  sourceVar: string;
  rows: string[];
  columns?: string[];
  values: AnalyticsValueSpec[];
  filters: AnalyticsFilterSpec[];
}

export type AnalyticsRunResult = RunResult & {
  code: string;
};

const AGG_FN_MAP: Record<AnalyticsAggFn, string> = {
  sum: "sum",
  count: "count",
  avg: "mean",
  min: "min",
  max: "max",
  count_distinct: "nunique",
};

function defaultAlias(spec: AnalyticsValueSpec): string {
  if (spec.alias && spec.alias.trim().length > 0) {
    return spec.alias.trim();
  }
  const colPart = spec.column === "*" || spec.column === "" ? "rows" : spec.column;
  return `${spec.fn}_${colPart}`;
}

function buildFilterLines(filters: AnalyticsFilterSpec[]): string[] {
  const lines: string[] = [];
  for (const filter of filters) {
    const colLit = toPyLiteral(filter.column);
    switch (filter.op) {
      case "is_null":
        lines.push(`_df = _df[_df[${colLit}].isna()]`);
        break;
      case "is_not_null":
        lines.push(`_df = _df[_df[${colLit}].notna()]`);
        break;
      case "in": {
        const items = Array.isArray(filter.value)
          ? filter.value
          : filter.value === undefined
            ? []
            : [filter.value];
        lines.push(`_df = _df[_df[${colLit}].isin(${toPyLiteral(items)})]`);
        break;
      }
      case "contains": {
        const needle = String(
          Array.isArray(filter.value) ? (filter.value[0] ?? "") : (filter.value ?? ""),
        );
        lines.push(
          `_df = _df[_df[${colLit}].astype(str).str.contains(${toPyLiteral(needle)}, case=False, na=False, regex=False)]`,
        );
        break;
      }
      case "like": {
        const pattern = String(
          Array.isArray(filter.value) ? (filter.value[0] ?? "") : (filter.value ?? ""),
        );
        const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regexPattern = `^${escaped.replace(/%/g, ".*").replace(/_/g, ".")}$`;
        lines.push(
          `_df = _df[_df[${colLit}].astype(str).str.contains(${toPyLiteral(regexPattern)}, case=True, na=False, regex=True)]`,
        );
        break;
      }
      case "=":
      case "!=":
      case "<>":
      case ">":
      case "<":
      case ">=":
      case "<=": {
        const pyOp = filter.op === "=" ? "==" : filter.op === "<>" ? "!=" : filter.op;
        const scalar = Array.isArray(filter.value) ? filter.value[0] : filter.value;
        lines.push(`_df = _df[_df[${colLit}] ${pyOp} ${toPyLiteral(scalar)}]`);
        break;
      }
    }
  }
  return lines;
}

function buildFlatShowAsLines(
  spec: AnalyticsValueSpec,
  alias: string,
  rowCols: string[],
): string[] {
  const colLit = toPyLiteral(alias);
  switch (spec.showAs) {
    case "pct_of_total":
      return [
        `_tot = float(_res[${colLit}].sum()) if len(_res) > 0 else 0.0`,
        `_res[${colLit}] = (_res[${colLit}].astype(float) * 100.0 / _tot) if _tot != 0.0 else 0.0`,
      ];
    case "pct_of_row":
      if (rowCols.length > 1) {
        const parentLit = toPyStrList(rowCols.slice(0, -1));
        return [
          `_parent = _res.groupby(${parentLit}, dropna=False)[${colLit}].transform("sum").astype(float)`,
          `_res[${colLit}] = np.where(_parent != 0.0, _res[${colLit}].astype(float) * 100.0 / _parent, 0.0)`,
        ];
      }
      return [
        `_res[${colLit}] = np.where(_res[${colLit}].astype(float) != 0.0, 100.0, 0.0)`,
      ];
    case "running_total":
      return [`_res[${colLit}] = _res[${colLit}].cumsum()`];
    case "rank":
      return [
        `_res[${colLit}] = _res[${colLit}].rank(method="min", ascending=False).astype("int64")`,
      ];
    default:
      return [];
  }
}

function buildPivotShowAsLines(pivVar: string, spec: AnalyticsValueSpec): string[] {
  switch (spec.showAs) {
    case "pct_of_total":
      return [
        `_grand = float(np.nansum(${pivVar}.to_numpy(dtype=float))) if len(${pivVar}) > 0 else 0.0`,
        `${pivVar} = (${pivVar}.astype(float) * 100.0 / _grand) if (_grand != 0.0 and not np.isnan(_grand)) else (${pivVar}.astype(float) * 0.0)`,
      ];
    case "pct_of_row":
      return [
        `_row_sums = ${pivVar}.astype(float).sum(axis=1)`,
        `${pivVar} = ${pivVar}.astype(float).div(_row_sums.replace(0, np.nan), axis=0).fillna(0.0) * 100.0`,
      ];
    case "running_total":
      return [`${pivVar} = ${pivVar}.cumsum(axis=0)`];
    case "rank":
      return [
        `${pivVar} = ${pivVar}.rank(method="min", ascending=False, axis=0).astype("int64")`,
      ];
    default:
      return [];
  }
}

function buildSingleRowExpr(spec: AnalyticsValueSpec): string {
  const isStar = spec.column === "*" || spec.column === "";
  if (spec.fn === "count" && isStar) {
    return "int(len(_df))";
  }
  const colExpr = `_df[${toPyLiteral(spec.column)}]`;
  switch (spec.fn) {
    case "sum":
      return `float(${colExpr}.sum()) if len(_df) > 0 else 0.0`;
    case "count":
      return `int(${colExpr}.count())`;
    case "avg":
      return `float(${colExpr}.mean()) if len(_df) > 0 else 0.0`;
    case "min":
      return `${colExpr}.min() if len(_df) > 0 else None`;
    case "max":
      return `${colExpr}.max() if len(_df) > 0 else None`;
    case "count_distinct":
      return `int(${colExpr}.nunique())`;
  }
}

/**
 * Compiles an `AnalyticsConfig` into a non-mutating `pandas` script
 * (`groupby`, `pd.pivot_table`, filters, and `showAs` window transforms).
 */
export function buildAnalyticsPython(cfg: AnalyticsConfig): string {
  const sourceIdent = assertPyIdent(cfg.sourceVar, "sourceVar");
  const rows = cfg.rows.filter((c) => c.trim().length > 0);
  const pivotCols = (cfg.columns ?? []).filter((c) => c.trim().length > 0);
  const values: AnalyticsValueSpec[] =
    cfg.values.length > 0
      ? cfg.values
      : [{ fn: "count", column: "*", alias: "total_rows" }];

  const lines: string[] = [
    "import pandas as pd",
    "import numpy as np",
    `_df = ${sourceIdent}.copy()`,
    ...buildFilterLines(cfg.filters),
  ];

  const needsRowHelper = values.some(
    (v) => v.column === "*" || v.column === "",
  );
  if (needsRowHelper) {
    lines.push(`_df["__barthon_row__"] = 1`);
  }

  if (pivotCols.length > 0) {
    const useDummyIndex = rows.length === 0;
    if (useDummyIndex) {
      lines.push(`_df["__barthon_all__"] = "Total"`);
    }
    const indexCols = useDummyIndex ? ["__barthon_all__"] : rows;
    lines.push(`if len(_df) == 0:`);
    lines.push(`    _res = pd.DataFrame(columns=${toPyStrList(rows)})`);
    lines.push(`else:`);
    lines.push(`    _piv_parts = []`);

    values.forEach((spec, idx) => {
      const alias = defaultAlias(spec);
      const valCol =
        spec.column === "*" || spec.column === "" ? "__barthon_row__" : spec.column;
      const aggFn = AGG_FN_MAP[spec.fn];
      const pivVar = `_piv_${idx}`;
      lines.push(
        `    ${pivVar} = pd.pivot_table(_df, index=${toPyStrList(indexCols)}, columns=${toPyStrList(pivotCols)}, values=${toPyLiteral(valCol)}, aggfunc=${toPyLiteral(aggFn)}, fill_value=0, dropna=False)`,
      );
      lines.push(
        `    ${pivVar}.columns = [${toPyLiteral(`${alias}__`)} + ('_'.join('NULL' if pd.isna(x) else str(x) for x in col) if isinstance(col, tuple) else ('NULL' if pd.isna(col) else str(col))) for col in ${pivVar}.columns]`,
      );
      for (const showLine of buildPivotShowAsLines(pivVar, spec)) {
        lines.push(`    ${showLine}`);
      }
      lines.push(`    _piv_parts.append(${pivVar})`);
    });

    lines.push(`    _res = pd.concat(_piv_parts, axis=1).reset_index()`);
    if (useDummyIndex) {
      lines.push(`    _res = _res.drop(columns=["__barthon_all__"])`);
    } else {
      lines.push(
        `    _res = _res.sort_values(by=${toPyStrList(rows)}, ascending=True, kind="mergesort").reset_index(drop=True)`,
      );
    }
  } else if (rows.length > 0) {
    const aggEntries = values.map((spec) => {
      const alias = defaultAlias(spec);
      const targetCol =
        spec.column === "*" || spec.column === "" ? "__barthon_row__" : spec.column;
      const aggFn = AGG_FN_MAP[spec.fn];
      return `${toPyLiteral(alias)}: pd.NamedAgg(column=${toPyLiteral(targetCol)}, aggfunc=${toPyLiteral(aggFn)})`;
    });

    lines.push(
      `_res = _df.groupby(${toPyStrList(rows)}, as_index=False, dropna=False).agg(**{${aggEntries.join(", ")}})`,
    );
    lines.push(
      `_res = _res.sort_values(by=${toPyStrList(rows)}, ascending=True, kind="mergesort").reset_index(drop=True)`,
    );
    for (const spec of values) {
      const alias = defaultAlias(spec);
      lines.push(...buildFlatShowAsLines(spec, alias, rows));
    }
  } else {
    const dictEntries = values.map((spec) => {
      const alias = defaultAlias(spec);
      return `${toPyLiteral(alias)}: [${buildSingleRowExpr(spec)}]`;
    });
    lines.push(`_res = pd.DataFrame({${dictEntries.join(", ")}})`);
    for (const spec of values) {
      const alias = defaultAlias(spec);
      lines.push(...buildFlatShowAsLines(spec, alias, []));
    }
  }

  lines.push("_res");
  return lines.join("\n");
}

/**
 * Compiles an `AnalyticsConfig` to Python and executes it in an isolated
 * namespace clone (`exprOnly: true`) via `PythonEngine`.
 */
export async function runAnalytics(
  engine: PythonEngine,
  cfg: AnalyticsConfig,
): Promise<AnalyticsRunResult> {
  const code = buildAnalyticsPython(cfg);
  const res = await engine.run(code, { exprOnly: true });
  return { ...res, code };
}
