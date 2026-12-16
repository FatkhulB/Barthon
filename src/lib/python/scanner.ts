import type { PyToken, PyTokenKind } from "./types";

const PYTHON_KEYWORDS = new Set([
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

const PYTHON_BUILTINS = new Set([
  "abs",
  "all",
  "any",
  "bin",
  "bool",
  "bytes",
  "callable",
  "chr",
  "classmethod",
  "complex",
  "dict",
  "dir",
  "divmod",
  "enumerate",
  "filter",
  "float",
  "format",
  "frozenset",
  "getattr",
  "hasattr",
  "hash",
  "hex",
  "id",
  "input",
  "int",
  "isinstance",
  "issubclass",
  "iter",
  "len",
  "list",
  "map",
  "max",
  "min",
  "next",
  "object",
  "oct",
  "open",
  "ord",
  "pow",
  "print",
  "property",
  "range",
  "repr",
  "reversed",
  "round",
  "set",
  "setattr",
  "slice",
  "sorted",
  "staticmethod",
  "str",
  "sum",
  "super",
  "tuple",
  "type",
  "vars",
  "zip",
]);

const STRING_PREFIXES = new Set([
  "r",
  "u",
  "b",
  "f",
  "fr",
  "rf",
  "br",
  "rb",
]);

const MULTI_CHAR_OPERATORS = [
  "**=",
  "//=",
  ">>=",
  "<<=",
  "**",
  "//",
  "==",
  "!=",
  "<=",
  ">=",
  "->",
  ":=",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "@=",
  "&=",
  "|=",
  "^=",
  "<<",
  ">>",
];

const SINGLE_CHAR_OPERATORS = new Set([
  "+",
  "-",
  "*",
  "/",
  "%",
  "@",
  "&",
  "|",
  "^",
  "~",
  "<",
  ">",
  "=",
]);

const PUNCT_CHARS = new Set(["(", ")", "[", "]", "{", "}", ",", ":", ";", "."]);

function isAsciiDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

function isWordStart(ch: string): boolean {
  if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_") {
    return true;
  }
  return ch.charCodeAt(0) >= 0x80;
}

function isWordContinue(ch: string): boolean {
  return isWordStart(ch) || isAsciiDigit(ch);
}

function isWhitespaceChar(ch: string): boolean {
  return ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "\v";
}

function readWhitespace(code: string, start: number): number {
  let pos = start;
  while (pos < code.length && isWhitespaceChar(code[pos])) {
    pos++;
  }
  return pos;
}

function readLineComment(code: string, start: number): number {
  let pos = start + 1;
  while (pos < code.length && code[pos] !== "\n" && code[pos] !== "\r") {
    pos++;
  }
  return pos;
}

function matchStringPrefix(
  code: string,
  pos: number,
): { quoteIdx: number; isFString: boolean } | null {
  const two = code.slice(pos, pos + 2).toLowerCase();
  if (two.length === 2 && STRING_PREFIXES.has(two)) {
    const q = code[pos + 2];
    if (q === "'" || q === '"') {
      return { quoteIdx: pos + 2, isFString: two.includes("f") };
    }
  }
  const one = code[pos]?.toLowerCase() ?? "";
  if (STRING_PREFIXES.has(one)) {
    const q = code[pos + 1];
    if (q === "'" || q === '"') {
      return { quoteIdx: pos + 1, isFString: one === "f" };
    }
  }
  return null;
}

function readStringBody(code: string, quoteIdx: number, isFString: boolean): number {
  const quoteChar = code[quoteIdx];
  const isTriple = code[quoteIdx + 1] === quoteChar && code[quoteIdx + 2] === quoteChar;
  const delimLen = isTriple ? 3 : 1;
  let pos = quoteIdx + delimLen;

  while (pos < code.length) {
    const ch = code[pos];

    if (!isTriple && (ch === "\n" || ch === "\r")) {
      return pos;
    }

    if (ch === "\\") {
      pos += pos + 1 < code.length ? 2 : 1;
      continue;
    }

    if (isTriple) {
      if (ch === quoteChar && code[pos + 1] === quoteChar && code[pos + 2] === quoteChar) {
        return pos + 3;
      }
    } else if (ch === quoteChar) {
      return pos + 1;
    }

    if (isFString && ch === "{") {
      if (code[pos + 1] === "{") {
        pos += 2;
        continue;
      }
      pos++;
      let braceDepth = 1;
      while (pos < code.length && braceDepth > 0) {
        const inner = code[pos];
        if (!isTriple && (inner === "\n" || inner === "\r")) {
          return pos;
        }
        if (inner === "\\") {
          pos += pos + 1 < code.length ? 2 : 1;
          continue;
        }
        if (inner === "'" || inner === '"') {
          pos = readStringBody(code, pos, false);
          continue;
        }
        if (inner === "{") {
          braceDepth++;
        } else if (inner === "}") {
          braceDepth--;
        }
        pos++;
      }
      continue;
    }

    pos++;
  }

  return pos;
}

function readDigitsWithUnderscores(code: string, start: number): number {
  let pos = start;
  while (pos < code.length && (isAsciiDigit(code[pos]) || code[pos] === "_")) {
    pos++;
  }
  return pos;
}

function readNumber(code: string, start: number): number {
  let pos = start;
  if (code[pos] === "0") {
    const prefix = code[pos + 1];
    if (prefix === "x" || prefix === "X") {
      pos += 2;
      while (pos < code.length && /[0-9a-fA-F_]/.test(code[pos])) pos++;
      return pos;
    }
    if (prefix === "b" || prefix === "B") {
      pos += 2;
      while (pos < code.length && /[01_]/.test(code[pos])) pos++;
      return pos;
    }
    if (prefix === "o" || prefix === "O") {
      pos += 2;
      while (pos < code.length && /[0-7_]/.test(code[pos])) pos++;
      return pos;
    }
  }

  pos = readDigitsWithUnderscores(code, pos);
  if (code[pos] === ".") {
    pos++;
    pos = readDigitsWithUnderscores(code, pos);
  }
  if (
    (code[pos] === "e" || code[pos] === "E") &&
    (isAsciiDigit(code[pos + 1] ?? "") ||
      ((code[pos + 1] === "+" || code[pos + 1] === "-") && isAsciiDigit(code[pos + 2] ?? "")))
  ) {
    pos++;
    if (code[pos] === "+" || code[pos] === "-") pos++;
    pos = readDigitsWithUnderscores(code, pos);
  }
  if (code[pos] === "j" || code[pos] === "J") {
    pos++;
  }
  return pos;
}

function readOperator(code: string, pos: number): number | null {
  for (const op of MULTI_CHAR_OPERATORS) {
    if (code.startsWith(op, pos)) {
      return pos + op.length;
    }
  }
  if (SINGLE_CHAR_OPERATORS.has(code[pos])) {
    return pos + 1;
  }
  return null;
}

function isAtLineStart(code: string, pos: number): boolean {
  let i = pos - 1;
  while (i >= 0) {
    const ch = code[i];
    if (ch === "\n" || ch === "\r") return true;
    if (ch !== " " && ch !== "\t") return false;
    i--;
  }
  return true;
}

/**
 * Lossless Python 3.12+ lexical scanner. Concatenating `token.text` reproduces `code` byte-for-byte
 * and never throws on unterminated strings, f-strings, or unbalanced brackets.
 */
export function scanPython(code: string): PyToken[] {
  const tokens: PyToken[] = [];
  let pos = 0;
  let prevSignificantText = "";
  let prevSignificantKind: PyTokenKind | null = null;

  const push = (kind: PyTokenKind, end: number) => {
    const text = code.slice(pos, end);
    tokens.push({ kind, text, start: pos, end });
    if (kind !== "whitespace" && kind !== "comment") {
      prevSignificantText = text;
      prevSignificantKind = kind;
    }
    pos = end;
  };

  while (pos < code.length) {
    const ch = code[pos];

    if (isWhitespaceChar(ch)) {
      push("whitespace", readWhitespace(code, pos));
      continue;
    }

    if (ch === "#") {
      push("comment", readLineComment(code, pos));
      continue;
    }

    const prefixed = matchStringPrefix(code, pos);
    if (prefixed) {
      const end = readStringBody(code, prefixed.quoteIdx, prefixed.isFString);
      push(prefixed.isFString ? "fstring" : "string", end);
      continue;
    }

    if (ch === "'" || ch === '"') {
      push("string", readStringBody(code, pos, false));
      continue;
    }

    if (ch === "@" && isAtLineStart(code, pos) && isWordStart(code[pos + 1] ?? "")) {
      let end = pos + 2;
      while (end < code.length && isWordContinue(code[end])) end++;
      push("decorator", end);
      continue;
    }

    if (isAsciiDigit(ch) || (ch === "." && isAsciiDigit(code[pos + 1] ?? ""))) {
      push("number", readNumber(code, pos));
      continue;
    }

    if (isWordStart(ch)) {
      let end = pos + 1;
      while (end < code.length && isWordContinue(code[end])) end++;
      const raw = code.slice(pos, end);
      const afterDot = prevSignificantKind === "punct" && prevSignificantText === ".";
      let kind: PyTokenKind = "ident";
      if (!afterDot) {
        if (PYTHON_KEYWORDS.has(raw)) {
          kind = "keyword";
        } else if (PYTHON_BUILTINS.has(raw)) {
          kind = "builtin";
        }
      }
      push(kind, end);
      continue;
    }

    const opEnd = readOperator(code, pos);
    if (opEnd !== null) {
      push("operator", opEnd);
      continue;
    }

    if (PUNCT_CHARS.has(ch)) {
      push("punct", pos + 1);
      continue;
    }

    push("unknown", pos + 1);
  }

  return tokens;
}
