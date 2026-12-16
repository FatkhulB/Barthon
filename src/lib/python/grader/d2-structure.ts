import { scanPython } from "../scanner";
import type {
  CodeShape,
  CodeShapeBooleanKey,
  DatasetSpec,
  Diagnostic,
  DimensionResult,
  GradingSpec,
  PythonConstruct,
} from "../types";

function matchesCall(calls: string[], target: string): boolean {
  return calls.some((c) => c === target || c.endsWith(`.${target}`));
}

function matchesConstruct(shape: CodeShape, construct: PythonConstruct): boolean {
  if (construct.startsWith("call:")) {
    return matchesCall(shape.calls, construct.slice(5));
  }
  if (construct.startsWith("import:")) {
    const mod = construct.slice(7);
    return shape.imports.some((imp) => imp === mod || imp.startsWith(`${mod}.`));
  }
  if (construct.startsWith("fn:")) {
    const name = construct.slice(3);
    return shape.functionNames.includes(name) || matchesCall(shape.calls, name);
  }
  const key = construct as CodeShapeBooleanKey;
  return Boolean(shape[key]);
}

function collectIdentTokens(code: string): Set<string> {
  const idents = new Set<string>();
  for (const tok of scanPython(code)) {
    if (tok.kind === "ident" || tok.kind === "builtin") {
      idents.add(tok.text);
    }
  }
  return idents;
}

/**
 * D2: Verifies CPython AST structure, anti-hardcode checks, and required/forbidden constructs.
 */
export function gradeD2Structure(args: {
  spec: GradingSpec;
  code: string;
  dataset: DatasetSpec;
  refShape: CodeShape;
  userShape: CodeShape;
}): DimensionResult {
  const { spec, code, dataset, refShape, userShape } = args;
  const diagnostics: Diagnostic[] = [];

  if (userShape.parseFailed) {
    diagnostics.push({ code: "D2_PARSE_FAILED", severity: "error", params: {} });
    return { passed: false, diagnostics };
  }

  if (!refShape.onlyConstants && userShape.onlyConstants) {
    diagnostics.push({ code: "D2_ONLY_CONSTANTS_HARDCODE", severity: "error", params: {} });
  } else if (spec.checkTarget.kind !== "callable") {
    const datasetSymbols = [
      ...dataset.tables.map((t) => t.name),
      ...dataset.variables.map((v) => v.name),
    ];
    if (datasetSymbols.length > 0) {
      const refIdents = collectIdentTokens(spec.referenceCode);
      const userIdents = collectIdentTokens(code);
      const refUsesDataset = datasetSymbols.some((sym) => refIdents.has(sym));
      const userUsesDataset = datasetSymbols.some((sym) => userIdents.has(sym));
      if (refUsesDataset && !userUsesDataset) {
        diagnostics.push({ code: "D2_MISSING_DATASET_REF", severity: "error", params: {} });
      }
    }
  }

  if (
    spec.checkTarget.kind === "callable" &&
    !userShape.hasFunctionDef
  ) {
    diagnostics.push({
      code: "D2_MISSING_CALLABLE_DEF",
      severity: "error",
      params: { name: spec.checkTarget.name },
    });
  }

  for (const req of spec.requiredConstructs) {
    if (!matchesConstruct(userShape, req)) {
      diagnostics.push({
        code: "D2_MISSING_REQUIRED_CONSTRUCT",
        severity: "error",
        params: { construct: req },
      });
    }
  }

  for (const forb of spec.forbiddenConstructs) {
    if (matchesConstruct(userShape, forb)) {
      diagnostics.push({
        code: "D2_FORBIDDEN_CONSTRUCT",
        severity: "error",
        params: { construct: forb },
      });
    }
  }

  return { passed: diagnostics.length === 0, diagnostics };
}
