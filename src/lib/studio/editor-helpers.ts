import type { DatasetSpec } from "@/lib/python";

export interface AutocompleteItem {
  label: string;
  kind: "keyword" | "builtin" | "variable" | "table" | "column" | "method";
  detail?: string;
}

const PYTHON_KEYWORDS = [
  "def",
  "return",
  "if",
  "elif",
  "else",
  "for",
  "in",
  "while",
  "break",
  "continue",
  "pass",
  "try",
  "except",
  "finally",
  "raise",
  "with",
  "as",
  "import",
  "from",
  "class",
  "lambda",
  "yield",
  "and",
  "or",
  "not",
  "is",
  "None",
  "True",
  "False",
  "assert",
  "match",
  "case",
];

const PYTHON_BUILTINS = [
  "print",
  "len",
  "sum",
  "min",
  "max",
  "sorted",
  "reversed",
  "enumerate",
  "zip",
  "range",
  "map",
  "filter",
  "any",
  "all",
  "round",
  "abs",
  "int",
  "float",
  "str",
  "bool",
  "list",
  "tuple",
  "dict",
  "set",
  "isinstance",
  "type",
  "id",
];

const COMMON_METHODS = [
  "append",
  "extend",
  "get",
  "items",
  "keys",
  "values",
  "strip",
  "lower",
  "upper",
  "split",
  "join",
  "replace",
  "copy",
  "groupby",
  "agg",
  "merge",
  "sort_values",
  "reset_index",
  "fillna",
  "dropna",
  "drop_duplicates",
  "assign",
  "rename",
  "pivot_table",
  "melt",
  "value_counts",
  "head",
  "round",
];

export function extractPrefixAtCursor(
  code: string,
  cursor: number,
): { start: number; prefix: string; afterDot: boolean } {
  const safeCursor = Math.max(0, Math.min(cursor, code.length));
  let start = safeCursor;
  while (start > 0 && /[A-Za-z0-9_]/.test(code[start - 1])) {
    start -= 1;
  }
  const prefix = code.slice(start, safeCursor);
  const afterDot = start > 0 && code[start - 1] === ".";
  return { start, prefix, afterDot };
}

export function buildPythonAutocomplete(
  code: string,
  cursor: number,
  dataset: DatasetSpec,
): AutocompleteItem[] {
  const { prefix, afterDot } = extractPrefixAtCursor(code, cursor);
  const q = prefix.toLowerCase();
  const items: AutocompleteItem[] = [];
  const seen = new Set<string>();

  const push = (item: AutocompleteItem) => {
    const key = `${item.kind}:${item.label}`;
    if (seen.has(key)) return;
    if (q && !item.label.toLowerCase().startsWith(q)) return;
    if (!q && !afterDot) return;
    seen.add(key);
    items.push(item);
  };

  if (afterDot) {
    for (const method of COMMON_METHODS) {
      push({ label: method, kind: "method" });
    }
    for (const table of dataset.tables) {
      for (const col of table.columns) {
        push({ label: col.name, kind: "column", detail: `${table.name} (${col.dtype})` });
      }
    }
    return items.slice(0, 14);
  }

  for (const v of dataset.variables) {
    push({ label: v.name, kind: "variable", detail: v.type });
  }
  for (const t of dataset.tables) {
    push({ label: t.name, kind: "table", detail: "DataFrame" });
    for (const col of t.columns) {
      push({ label: col.name, kind: "column", detail: col.dtype });
    }
  }
  for (const fn of PYTHON_BUILTINS) {
    push({ label: fn, kind: "builtin" });
  }
  for (const kw of PYTHON_KEYWORDS) {
    push({ label: kw, kind: "keyword" });
  }

  return items.slice(0, 14);
}

export function handlePythonTabIndent(
  code: string,
  cursor: number,
  shiftKey: boolean,
): { code: string; cursor: number } {
  const safeCursor = Math.max(0, Math.min(cursor, code.length));
  const lineStart = code.lastIndexOf("\n", safeCursor - 1) + 1;

  if (!shiftKey) {
    const indent = "    ";
    const nextCode = code.slice(0, safeCursor) + indent + code.slice(safeCursor);
    return { code: nextCode, cursor: safeCursor + indent.length };
  }

  const line = code.slice(lineStart);
  const match = /^ {1,4}/.exec(line);
  if (!match) return { code, cursor: safeCursor };
  const removeLen = match[0].length;
  const nextCode = code.slice(0, lineStart) + code.slice(lineStart + removeLen);
  const nextCursor = Math.max(lineStart, safeCursor - removeLen);
  return { code: nextCode, cursor: nextCursor };
}

export function handlePythonEnterIndent(
  code: string,
  cursor: number,
): { code: string; cursor: number } {
  const safeCursor = Math.max(0, Math.min(cursor, code.length));
  const lineStart = code.lastIndexOf("\n", safeCursor - 1) + 1;
  const lineBefore = code.slice(lineStart, safeCursor);
  const leadingSpaces = (/^[ \t]*/.exec(lineBefore)?.[0] ?? "").replace(/\t/g, "    ");
  const trimmedRight = lineBefore.trimEnd();
  const extraIndent = trimmedRight.endsWith(":") ? "    " : "";
  const insertion = `\n${leadingSpaces}${extraIndent}`;
  return {
    code: code.slice(0, safeCursor) + insertion + code.slice(safeCursor),
    cursor: safeCursor + insertion.length,
  };
}

export function togglePythonCommentAtCursor(
  code: string,
  cursor: number,
): { code: string; cursor: number } {
  const safeCursor = Math.max(0, Math.min(cursor, code.length));
  const lineStart = code.lastIndexOf("\n", safeCursor - 1) + 1;
  const lineEndIdx = code.indexOf("\n", safeCursor);
  const lineEnd = lineEndIdx === -1 ? code.length : lineEndIdx;
  const line = code.slice(lineStart, lineEnd);

  const match = /^([ \t]*)# ?(.*)$/.exec(line);
  let nextLine: string;
  let delta: number;
  if (match) {
    nextLine = `${match[1]}${match[2]}`;
    delta = nextLine.length - line.length;
  } else {
    const indent = /^[ \t]*/.exec(line)?.[0] ?? "";
    nextLine = `${indent}# ${line.slice(indent.length)}`;
    delta = 2;
  }

  return {
    code: code.slice(0, lineStart) + nextLine + code.slice(lineEnd),
    cursor: Math.max(lineStart, safeCursor + delta),
  };
}
