import { assertPyIdent, toPyLiteral, toPyStrList } from "./py-codegen";
import type { PythonEngine, RunResult } from "./types";

export type EtlStepKind =
  | "strip_whitespace"
  | "cast_types"
  | "fill_missing"
  | "drop_duplicates"
  | "filter_rows"
  | "replace_values"
  | "split_column"
  | "melt_unpivot"
  | "merge_lookup"
  | "groupby_agg"
  | "sort_values";

export type EtlFilterOp =
  | "="
  | "!="
  | "<>"
  | ">"
  | "<"
  | ">="
  | "<="
  | "in"
  | "contains"
  | "is_null"
  | "is_not_null"
  | "not_empty";

export type EtlCastDtype = "int" | "float" | "str" | "bool" | "datetime";

export type EtlStep =
  | {
      id?: string;
      type: "strip_whitespace";
      columns?: string[];
      collapseSpaces?: boolean;
    }
  | {
      id?: string;
      type: "cast_types";
      casts: Array<{
        column: string;
        dtype: EtlCastDtype;
        errors?: "coerce" | "raise";
      }>;
    }
  | {
      id?: string;
      type: "fill_missing";
      column: string;
      strategy?: "ffill" | "bfill" | "value" | "mean" | "median";
      value?: string | number | boolean;
    }
  | {
      id?: string;
      type: "drop_duplicates";
      subset?: string[];
      keep?: "first" | "last" | false;
    }
  | {
      id?: string;
      type: "filter_rows";
      column: string;
      op: EtlFilterOp;
      value?: string | number | boolean | Array<string | number>;
    }
  | {
      id?: string;
      type: "replace_values";
      column: string;
      find: string | number | boolean | null;
      replace: string | number | boolean | null;
      mode?: "exact" | "substring";
    }
  | {
      id?: string;
      type: "split_column";
      column: string;
      delimiter: string;
      into: string[];
      dropSource?: boolean;
    }
  | {
      id?: string;
      type: "melt_unpivot";
      idVars: string[];
      valueVars: string[];
      varName?: string;
      valueName?: string;
    }
  | {
      id?: string;
      type: "merge_lookup";
      rightVar: string;
      on?: string | string[];
      leftOn?: string | string[];
      rightOn?: string | string[];
      how?: "left" | "inner" | "right" | "outer";
      validate?: "many_to_one" | "one_to_one" | "one_to_many" | "many_to_many";
      suffixes?: [string, string];
    }
  | {
      id?: string;
      type: "groupby_agg";
      groupBy: string[];
      aggregates: Array<{
        fn: "sum" | "count" | "avg" | "min" | "max" | "nunique";
        column: string;
        alias?: string;
      }>;
    }
  | {
      id?: string;
      type: "sort_values";
      by: Array<{ column: string; dir?: "asc" | "desc" }>;
    };

export interface EtlStepFunction {
  name: string;
  type: EtlStepKind;
  code: string;
}

export interface EtlBuildResult {
  code: string;
  stepFunctions: EtlStepFunction[];
}

export interface EtlRunOptions {
  upToStep?: number;
}

export type EtlRunResult = RunResult & {
  code: string;
  stepFunctions: EtlStepFunction[];
};

const ETL_AGG_MAP: Record<"sum" | "count" | "avg" | "min" | "max" | "nunique", string> = {
  sum: "sum",
  count: "count",
  avg: "mean",
  min: "min",
  max: "max",
  nunique: "nunique",
};

function compileStepBody(step: EtlStep): string[] {
  switch (step.type) {
    case "strip_whitespace": {
      const targetCols =
        step.columns && step.columns.length > 0
          ? toPyStrList(step.columns)
          : `[c for c in _df.columns if pd.api.types.is_object_dtype(_df[c]) or pd.api.types.is_string_dtype(_df[c])]`;
      const collapse = step.collapseSpaces !== false;
      const stripExpr = collapse
        ? `_s[_mask].astype(str).str.strip().str.replace(r"\\s+", " ", regex=True)`
        : `_s[_mask].astype(str).str.strip()`;
      return [
        `for _col in ${targetCols}:`,
        `    if _col in _df.columns:`,
        `        _s = _df[_col]`,
        `        _mask = _s.notna()`,
        `        _df.loc[_mask, _col] = ${stripExpr}`,
      ];
    }

    case "cast_types": {
      const lines: string[] = [];
      for (const cast of step.casts) {
        const colLit = toPyLiteral(cast.column);
        const errors = cast.errors ?? "coerce";
        switch (cast.dtype) {
          case "int":
            lines.push(
              `_num = pd.to_numeric(_df[${colLit}], errors=${toPyLiteral(errors)})`,
              `if not _num.isna().any() and (_num % 1 == 0).all():`,
              `    _df[${colLit}] = _num.astype("int64")`,
              `elif (_num.dropna() % 1 == 0).all():`,
              `    _df[${colLit}] = _num.astype("Int64")`,
              `else:`,
              `    _df[${colLit}] = np.trunc(_num).astype("Int64")`,
            );
            break;
          case "float":
            lines.push(
              `_df[${colLit}] = pd.to_numeric(_df[${colLit}], errors=${toPyLiteral(errors)}).astype("float64")`,
            );
            break;
          case "str":
            lines.push(
              `_df[${colLit}] = _df[${colLit}].where(_df[${colLit}].isna(), _df[${colLit}].astype(str))`,
            );
            break;
          case "bool":
            lines.push(
              `_bool_map = {"true": True, "1": True, "yes": True, "ya": True, "false": False, "0": False, "no": False, "tidak": False}`,
              `_df[${colLit}] = _df[${colLit}].map(lambda v: _bool_map.get(str(v).strip().lower(), bool(v)) if pd.notna(v) else False).astype(bool)`,
            );
            break;
          case "datetime":
            lines.push(
              `_df[${colLit}] = pd.to_datetime(_df[${colLit}], errors=${toPyLiteral(errors)})`,
            );
            break;
        }
      }
      return lines;
    }

    case "fill_missing": {
      const colLit = toPyLiteral(step.column);
      const strategy =
        step.strategy ?? (step.value !== undefined ? "value" : "ffill");
      switch (strategy) {
        case "ffill":
          return [`_df[${colLit}] = _df[${colLit}].ffill()`];
        case "bfill":
          return [`_df[${colLit}] = _df[${colLit}].bfill()`];
        case "mean":
          return [`_df[${colLit}] = _df[${colLit}].fillna(_df[${colLit}].mean())`];
        case "median":
          return [`_df[${colLit}] = _df[${colLit}].fillna(_df[${colLit}].median())`];
        case "value":
          return [
            `_df[${colLit}] = _df[${colLit}].fillna(${toPyLiteral(step.value ?? null)})`,
          ];
      }
    }

    case "drop_duplicates": {
      const subsetExpr =
        step.subset && step.subset.length > 0 ? toPyStrList(step.subset) : "None";
      const keepExpr = step.keep === undefined ? `"first"` : toPyLiteral(step.keep);
      return [
        `_df = _df.drop_duplicates(subset=${subsetExpr}, keep=${keepExpr}).reset_index(drop=True)`,
      ];
    }

    case "filter_rows": {
      const colLit = toPyLiteral(step.column);
      let cond: string;
      switch (step.op) {
        case "is_null":
          cond = `_df[${colLit}].isna()`;
          break;
        case "is_not_null":
          cond = `_df[${colLit}].notna()`;
          break;
        case "not_empty":
          cond = `_df[${colLit}].notna() & (_df[${colLit}].astype(str).str.strip() != "")`;
          break;
        case "contains": {
          const needle = String(
            Array.isArray(step.value) ? (step.value[0] ?? "") : (step.value ?? ""),
          );
          cond = `_df[${colLit}].astype(str).str.contains(${toPyLiteral(needle)}, case=False, na=False, regex=False)`;
          break;
        }
        case "in": {
          const items = Array.isArray(step.value)
            ? step.value
            : step.value === undefined
              ? []
              : [step.value];
          cond = `_df[${colLit}].isin(${toPyLiteral(items)})`;
          break;
        }
        default: {
          const pyOp = step.op === "=" ? "==" : step.op === "<>" ? "!=" : step.op;
          const scalar = Array.isArray(step.value) ? step.value[0] : step.value;
          cond = `_df[${colLit}] ${pyOp} ${toPyLiteral(scalar)}`;
          break;
        }
      }
      return [`_df = _df[${cond}].reset_index(drop=True)`];
    }

    case "replace_values": {
      const colLit = toPyLiteral(step.column);
      const isSubstring =
        step.mode === "substring" ||
        (step.mode !== "exact" &&
          typeof step.find === "string" &&
          typeof step.replace === "string");
      if (isSubstring) {
        return [
          `_mask = _df[${colLit}].notna()`,
          `_df.loc[_mask, ${colLit}] = _df.loc[_mask, ${colLit}].astype(str).str.replace(${toPyLiteral(String(step.find ?? ""))}, ${toPyLiteral(String(step.replace ?? ""))}, regex=False)`,
        ];
      }
      return [
        `_df[${colLit}] = _df[${colLit}].replace(${toPyLiteral(step.find)}, ${toPyLiteral(step.replace)})`,
      ];
    }

    case "split_column": {
      const colLit = toPyLiteral(step.column);
      const count = Math.max(1, step.into.length);
      const lines = [
        `_parts = _df[${colLit}].fillna("").astype(str).str.split(${toPyLiteral(step.delimiter)}, n=${count - 1}, expand=True)`,
      ];
      step.into.forEach((target, idx) => {
        lines.push(
          `_df[${toPyLiteral(target)}] = _parts[${idx}] if ${idx} in _parts.columns else ""`,
        );
      });
      if (step.dropSource) {
        lines.push(`_df = _df.drop(columns=[${colLit}])`);
      }
      return lines;
    }

    case "melt_unpivot": {
      const varName = step.varName ?? "attribute";
      const valueName = step.valueName ?? "value";
      return [
        `_df = pd.melt(_df, id_vars=${toPyStrList(step.idVars)}, value_vars=${toPyStrList(step.valueVars)}, var_name=${toPyLiteral(varName)}, value_name=${toPyLiteral(valueName)})`,
      ];
    }

    case "merge_lookup": {
      const rightIdent = assertPyIdent(step.rightVar, "rightVar");
      const how = step.how ?? "left";
      const args: string[] = [`_df`, rightIdent, `how=${toPyLiteral(how)}`];
      if (step.on !== undefined) {
        args.push(`on=${toPyLiteral(step.on)}`);
      } else if (step.leftOn !== undefined && step.rightOn !== undefined) {
        args.push(`left_on=${toPyLiteral(step.leftOn)}`);
        args.push(`right_on=${toPyLiteral(step.rightOn)}`);
      }
      if (step.validate) {
        args.push(`validate=${toPyLiteral(step.validate)}`);
      }
      if (step.suffixes) {
        args.push(
          `suffixes=(${toPyLiteral(step.suffixes[0])}, ${toPyLiteral(step.suffixes[1])})`,
        );
      }
      return [`_df = pd.merge(${args.join(", ")})`];
    }

    case "groupby_agg": {
      if (step.groupBy.length === 0) {
        const entries = step.aggregates.map((agg) => {
          const alias = agg.alias ?? `${agg.fn}_${agg.column}`;
          const colLit = toPyLiteral(agg.column);
          if (agg.fn === "count" && (agg.column === "*" || agg.column === "")) {
            return `${toPyLiteral(alias)}: [int(len(_df))]`;
          }
          const fn = ETL_AGG_MAP[agg.fn];
          return `${toPyLiteral(alias)}: [_df[${colLit}].${fn}() if len(_df) > 0 else 0]`;
        });
        return [`_df = pd.DataFrame({${entries.join(", ")}})`];
      }
      const needsRowHelper = step.aggregates.some(
        (agg) => agg.fn === "count" && (agg.column === "*" || agg.column === ""),
      );
      const aggDict = step.aggregates
        .map((agg) => {
          const alias = agg.alias ?? `${agg.fn}_${agg.column === "*" ? "rows" : agg.column}`;
          const fn = ETL_AGG_MAP[agg.fn];
          const targetCol =
            agg.fn === "count" && (agg.column === "*" || agg.column === "")
              ? "__barthon_row__"
              : agg.column;
          return `${toPyLiteral(alias)}: pd.NamedAgg(column=${toPyLiteral(targetCol)}, aggfunc=${toPyLiteral(fn)})`;
        })
        .join(", ");
      const lines: string[] = [];
      if (needsRowHelper) {
        lines.push(`_df["__barthon_row__"] = 1`);
      }
      lines.push(
        `_df = _df.groupby(${toPyStrList(step.groupBy)}, as_index=False, dropna=False).agg(**{${aggDict}})`,
      );
      return lines;
    }

    case "sort_values": {
      if (step.by.length === 0) return [];
      const cols = step.by.map((b) => b.column);
      const asc = step.by.map((b) => (b.dir ?? "asc") !== "desc");
      return [
        `_df = _df.sort_values(by=${toPyStrList(cols)}, ascending=${toPyLiteral(asc)}, kind="mergesort").reset_index(drop=True)`,
      ];
    }
  }
}

/**
 * Compiles an ordered array of `EtlStep` operations into chained Python functions
 * (`def step_1_<type>(df): ...`) operating on a copy of `sourceVar`.
 */
export function buildEtlPython(
  sourceVar: string,
  steps: EtlStep[],
): EtlBuildResult {
  const sourceIdent = assertPyIdent(sourceVar, "sourceVar");
  const stepFunctions: EtlStepFunction[] = steps.map((step, idx) => {
    const fnName = `step_${idx + 1}_${step.type}`;
    const bodyLines = compileStepBody(step).map((line) => `    ${line}`);
    const fnLines = [
      `def ${fnName}(df):`,
      `    _df = df.copy()`,
      ...bodyLines,
      `    return _df`,
    ];
    return {
      name: fnName,
      type: step.type,
      code: fnLines.join("\n"),
    };
  });

  const sections: string[] = [
    "import pandas as pd",
    "import numpy as np",
  ];
  for (const fn of stepFunctions) {
    sections.push("", fn.code);
  }
  sections.push("", `_etl_df = ${sourceIdent}.copy()`);
  for (const fn of stepFunctions) {
    sections.push(`_etl_df = ${fn.name}(_etl_df)`);
  }
  sections.push("_etl_df");

  return {
    code: sections.join("\n"),
    stepFunctions,
  };
}

/**
 * Executes an ETL pipeline up to `opts.upToStep` (0 = raw source, N = first N steps)
 * for deterministic step time-travel inside an isolated namespace clone.
 */
export async function runEtlPipeline(
  engine: PythonEngine,
  sourceVar: string,
  steps: EtlStep[],
  opts?: EtlRunOptions,
): Promise<EtlRunResult> {
  const limit =
    opts?.upToStep === undefined
      ? steps.length
      : Math.max(0, Math.min(steps.length, Math.floor(opts.upToStep)));
  const sliced = steps.slice(0, limit);
  const built = buildEtlPython(sourceVar, sliced);
  const res = await engine.run(built.code, { exprOnly: true });
  return {
    ...res,
    code: built.code,
    stepFunctions: built.stepFunctions,
  };
}

/**
 * Validates `month2SetupCode` via AST security analysis and simulates a Month-2
 * data refresh on an isolated `fork()`, reusing the exact same ETL steps.
 */
export async function simulateMonth2Refresh(
  engine: PythonEngine,
  sourceVar: string,
  steps: EtlStep[],
  month2SetupCode: string,
): Promise<EtlRunResult> {
  const built = buildEtlPython(sourceVar, steps);
  const analysis = await engine.analyze(month2SetupCode);
  if (!analysis.allowed) {
    return {
      ok: false,
      durationMs: 0,
      error: {
        code: "BLOCKED",
        type: "BlockedPrimitiveError",
        message: analysis.reason ?? "BLOCKED",
      },
      code: built.code,
      stepFunctions: built.stepFunctions,
    };
  }

  const fork = await engine.fork();
  try {
    const loadRes = await fork.run(month2SetupCode);
    if (!loadRes.ok) {
      return {
        ...loadRes,
        code: built.code,
        stepFunctions: built.stepFunctions,
      };
    }
    return await runEtlPipeline(fork, sourceVar, steps);
  } finally {
    await fork.dispose();
  }
}
