const PY_IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

const PY_KEYWORDS = new Set([
  "False",
  "None",
  "True",
  "and",
  "as",
  "assert",
  "async",
  "await",
  "break",
  "class",
  "continue",
  "def",
  "del",
  "elif",
  "else",
  "except",
  "finally",
  "for",
  "from",
  "global",
  "if",
  "import",
  "in",
  "is",
  "lambda",
  "nonlocal",
  "not",
  "or",
  "pass",
  "raise",
  "return",
  "try",
  "while",
  "with",
  "yield",
]);

/**
 * Validates that `name` is a safe, non-dunder Python identifier.
 */
export function assertPyIdent(name: string, label = "identifier"): string {
  const trimmed = name.trim();
  if (
    !PY_IDENT_RE.test(trimmed) ||
    trimmed.startsWith("__") ||
    PY_KEYWORDS.has(trimmed)
  ) {
    throw new Error(`INVALID_PY_IDENT:${label}:${name}`);
  }
  return trimmed;
}

/**
 * Formats a primitive JS value or array as a safe Python 3 literal.
 */
export function toPyLiteral(value: unknown): string {
  if (value === null || value === undefined) return "None";
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "float('nan')";
  }
  if (typeof value === "string") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => toPyLiteral(item)).join(", ")}]`;
  }
  return JSON.stringify(String(value));
}

/**
 * Formats a string array as a Python list literal of string literals.
 */
export function toPyStrList(items: readonly string[]): string {
  return `[${items.map((item) => JSON.stringify(item)).join(", ")}]`;
}
