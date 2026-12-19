import { scanPython } from "./scanner";
import type { GradingSpec } from "./types";

export const KNOWN_PYTHON_METHODS = new Set([
  "sum", "len", "min", "max", "sorted", "reversed", "enumerate", "zip", "range",
  "map", "filter", "any", "all", "abs", "round", "int", "float", "str", "bool",
  "list", "dict", "set", "tuple", "print", "isinstance", "Decimal", "ROUND_HALF_UP",
  "strip", "lstrip", "rstrip", "split", "join", "replace", "lower", "upper",
  "removeprefix", "removesuffix", "get", "items", "keys", "values", "append",
  "extend", "copy", "deepcopy", "setdefault", "groupby", "agg", "merge",
  "pivot_table", "sort_values", "sort_index", "fillna", "isna", "notna", "dropna",
  "assign", "rename", "reset_index", "set_index", "loc", "iloc", "melt", "explode",
  "json_normalize", "to_numeric", "rolling", "shift", "cumsum", "rank", "apply",
  "search", "findall", "sub", "strptime", "strftime", "timedelta", "lru_cache",
  "partial", "reduce", "dataclass", "field",
]);

export interface PythonStructuralScan {
  hasDef: boolean;
  hasClass: boolean;
  hasLoop: boolean;
  hasBranch: boolean;
  hasTryExcept: boolean;
  hasComprehension: boolean;
  hasYield: boolean;
  usesPandas: boolean;
  usesNumpy: boolean;
  usesGroupby: boolean;
  usesMerge: boolean;
  usesPivot: boolean;
  usesSort: boolean;
  usesFilter: boolean;
  constructs: string[];
  methods: string[];
}

/**
 * Extracts Python control-flow constructs and known stdlib/pandas/numpy methods
 * via `scanPython` without capturing user identifiers or literals.
 */
export function scanPythonStructure(code: string, spec?: GradingSpec): PythonStructuralScan {
  const tokens = scanPython(code).filter(
    (t) => t.kind !== "whitespace" && t.kind !== "comment",
  );
  const constructs = new Set<string>();
  const methods = new Set<string>();

  let hasDef = false;
  let hasClass = false;
  let hasLoop = false;
  let hasBranch = false;
  let hasTryExcept = false;
  let hasComprehension = false;
  let hasYield = false;
  let usesPandas = false;
  let usesNumpy = false;
  let usesGroupby = false;
  let usesMerge = false;
  let usesPivot = false;
  let usesSort = false;
  let usesFilter = false;

  for (const req of spec?.requiredConstructs ?? []) {
    if (req === "hasFunctionDef") { hasDef = true; constructs.add("def"); }
    if (req === "hasClassDef") { hasClass = true; constructs.add("class"); }
    if (req === "hasComprehension") { hasComprehension = true; constructs.add("comprehension"); }
    if (req === "hasTryExcept") { hasTryExcept = true; constructs.add("try/except"); }
    if (req === "hasGenerator") { hasYield = true; constructs.add("yield"); }
    if (req === "usesPandas") { usesPandas = true; constructs.add("pandas"); }
    if (req === "usesNumpy") { usesNumpy = true; constructs.add("numpy"); }
    if (req.startsWith("call:")) {
      const m = req.slice(5);
      if (KNOWN_PYTHON_METHODS.has(m)) methods.add(m);
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const next = tokens[i + 1]?.text ?? "";
    const prev = tokens[i - 1]?.text ?? "";

    if (tok.kind === "keyword") {
      if (tok.text === "def") { hasDef = true; constructs.add("def"); }
      else if (tok.text === "class") { hasClass = true; constructs.add("class"); }
      else if (tok.text === "for" || tok.text === "while") {
        hasLoop = true;
        constructs.add(tok.text);
      } else if (tok.text === "if" || tok.text === "elif" || tok.text === "else") {
        hasBranch = true;
        if (tok.text === "if") usesFilter = true;
        constructs.add("if/else");
      } else if (tok.text === "try" || tok.text === "except") {
        hasTryExcept = true;
        constructs.add("try/except");
      } else if (tok.text === "yield") {
        hasYield = true;
        constructs.add("yield");
      }
    }

    if ((tok.kind === "ident" || tok.kind === "builtin") && KNOWN_PYTHON_METHODS.has(tok.text)) {
      if (next === "(" || prev === ".") {
        methods.add(tok.text);
        if (tok.text === "groupby") { usesGroupby = true; usesPandas = true; }
        if (tok.text === "merge") { usesMerge = true; usesPandas = true; }
        if (tok.text === "pivot_table") { usesPivot = true; usesPandas = true; }
        if (tok.text === "sorted" || tok.text === "sort_values") usesSort = true;
        if (tok.text === "sort_values") usesPandas = true;
      }
    }

    if (tok.kind === "ident" && (tok.text === "pandas" || tok.text === "pd")) {
      usesPandas = true;
      constructs.add("pandas");
    }
    if (tok.kind === "ident" && (tok.text === "numpy" || tok.text === "np")) {
      usesNumpy = true;
      constructs.add("numpy");
    }
  }

  let delimDepth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.kind === "punct" && (t.text === "(" || t.text === "[" || t.text === "{")) {
      delimDepth++;
    } else if (t.kind === "punct" && (t.text === ")" || t.text === "]" || t.text === "}")) {
      delimDepth = Math.max(0, delimDepth - 1);
    } else if (t.kind === "keyword" && t.text === "for" && delimDepth > 0 && i > 0) {
      const prevTok = tokens[i - 1];
      if (!["(", "[", "{", ":", ",", ";"].includes(prevTok.text)) {
        hasComprehension = true;
        constructs.add("comprehension");
        break;
      }
    }
  }

  return {
    hasDef,
    hasClass,
    hasLoop,
    hasBranch,
    hasTryExcept,
    hasComprehension,
    hasYield,
    usesPandas,
    usesNumpy,
    usesGroupby,
    usesMerge,
    usesPivot,
    usesSort,
    usesFilter,
    constructs: Array.from(constructs),
    methods: Array.from(methods),
  };
}
