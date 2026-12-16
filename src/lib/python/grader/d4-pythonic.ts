import type {
  CodeShape,
  Diagnostic,
  DimensionResult,
  GradingSpec,
} from "../types";

/**
 * D4: Evaluates Pythonic hygiene & PEP-8 idioms from CPython AST `CodeShape`.
 */
export function gradeD4Pythonic(args: {
  spec: GradingSpec;
  refShape: CodeShape;
  userShape: CodeShape;
}): DimensionResult {
  const { spec, refShape, userShape } = args;
  const diagnostics: Diagnostic[] = [];

  if (userShape.parseFailed) {
    diagnostics.push({ code: "D4_PARSE_FAILED", severity: "warn", params: {} });
    return { passed: false, diagnostics };
  }

  if (userShape.hasBareExcept) {
    diagnostics.push({ code: "D4_BARE_EXCEPT", severity: "warn", params: {} });
  }

  if (userShape.hasMutableDefault) {
    diagnostics.push({ code: "D4_MUTABLE_DEFAULT", severity: "warn", params: {} });
  }

  if (userShape.hasEqNone) {
    diagnostics.push({ code: "D4_EQ_NONE", severity: "warn", params: {} });
  }

  if (userShape.hasNanEquality) {
    diagnostics.push({ code: "D4_NAN_EQUALITY", severity: "warn", params: {} });
  }

  if (userShape.hasRangeLen && !refShape.hasRangeLen && !spec.allowRangeLen) {
    diagnostics.push({ code: "D4_RANGE_LEN", severity: "warn", params: {} });
  }

  const refShadowSet = new Set(refShape.shadowedBuiltins);
  const newShadowed = userShape.shadowedBuiltins.filter((b) => !refShadowSet.has(b));
  if (newShadowed.length > 0) {
    diagnostics.push({
      code: "D4_SHADOWED_BUILTIN",
      severity: "warn",
      params: { names: newShadowed.join(","), name: newShadowed[0] },
    });
  }

  if (userShape.maxIfDepth > 3 && refShape.maxIfDepth <= 3) {
    diagnostics.push({
      code: "D4_DEEP_IF",
      severity: "warn",
      params: { depth: userShape.maxIfDepth },
    });
  }

  return { passed: diagnostics.length === 0, diagnostics };
}
