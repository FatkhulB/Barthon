import { scanPython } from "./scanner";
import type {
  FunctionAnnotationHint,
  PyToken,
  StyleAnnotationHints,
  StyleMode,
} from "./types";

const BINARY_SPACING_OPS = new Set([
  "=",
  "==",
  "!=",
  "<=",
  ">=",
  "<",
  ">",
  "+",
  "-",
  "*",
  "/",
  "//",
  "%",
  "**",
  "+=",
  "-=",
  "*=",
  "/=",
  "//=",
  "%=",
  "**=",
  "&=",
  "|=",
  "^=",
  ">>=",
  "<<=",
  ":=",
  "->",
  "&",
  "|",
  "^",
  "<<",
  ">>",
]);

const UNARY_CAPABLE_OPS = new Set(["+", "-", "~", "*", "**"]);

function isProtectedToken(tok: PyToken): boolean {
  return tok.kind === "string" || tok.kind === "fstring" || tok.kind === "comment";
}

function nextNonWsIndex(tokens: PyToken[], start: number): number {
  let i = start;
  while (i < tokens.length && tokens[i].kind === "whitespace") i++;
  return i;
}

function isProtectedLiteralText(tokens: PyToken[]): boolean {
  return tokens.every((t) => !isProtectedToken(t) || t.kind !== "comment");
}

function tokensToRaw(tokens: PyToken[]): string {
  return tokens.map((t) => t.text).join("");
}

function splitTopLevelCommas(tokens: PyToken[]): PyToken[][] {
  const parts: PyToken[][] = [];
  let current: PyToken[] = [];
  let depth = 0;

  for (const tok of tokens) {
    if (tok.kind === "punct" && (tok.text === "(" || tok.text === "[" || tok.text === "{")) {
      depth++;
      current.push(tok);
    } else if (tok.kind === "punct" && (tok.text === ")" || tok.text === "]" || tok.text === "}")) {
      depth = Math.max(0, depth - 1);
      current.push(tok);
    } else if (depth === 0 && tok.kind === "punct" && tok.text === ",") {
      parts.push(current);
      current = [];
    } else {
      current.push(tok);
    }
  }
  if (current.length > 0 || parts.length > 0) {
    parts.push(current);
  }
  return parts;
}

function findTopLevelPunctOrOp(tokens: PyToken[], text: string): number {
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.kind === "punct" && (tok.text === "(" || tok.text === "[" || tok.text === "{")) {
      depth++;
    } else if (tok.kind === "punct" && (tok.text === ")" || tok.text === "]" || tok.text === "}")) {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && (tok.kind === "punct" || tok.kind === "operator") && tok.text === text) {
      return i;
    }
  }
  return -1;
}

function trimTokenSlice(tokens: PyToken[]): PyToken[] {
  let start = 0;
  let end = tokens.length;
  while (start < end && tokens[start].kind === "whitespace") start++;
  while (end > start && tokens[end - 1].kind === "whitespace") end--;
  return tokens.slice(start, end);
}

function inferTypeFromDefault(defaultTokens: PyToken[]): string {
  const trimmed = trimTokenSlice(defaultTokens);
  if (trimmed.length === 0) return "object";
  if (trimmed.length === 1) {
    const t = trimmed[0];
    if (t.kind === "keyword" && (t.text === "True" || t.text === "False")) return "bool";
    if (t.kind === "number") {
      if (t.text.includes(".") || /[eE]/.test(t.text)) return "float";
      return "int";
    }
    if (t.kind === "string" || t.kind === "fstring") return "str";
  }
  if (trimmed.length === 2 && trimmed[0].text === "-" && trimmed[1].kind === "number") {
    return trimmed[1].text.includes(".") || /[eE]/.test(trimmed[1].text) ? "float" : "int";
  }
  const first = trimmed[0];
  if (first.kind === "punct" && first.text === "[") return "list";
  if (first.kind === "punct" && first.text === "{") return "dict";
  if (first.kind === "punct" && first.text === "(") return "tuple";
  return "object";
}

function formatParam(
  paramTokens: PyToken[],
  mode: StyleMode,
  fnHint?: FunctionAnnotationHint,
): string {
  const trimmed = trimTokenSlice(paramTokens);
  if (trimmed.length === 0) return "";

  const eqIdx = findTopLevelPunctOrOp(trimmed, "=");
  const headTokens = eqIdx >= 0 ? trimTokenSlice(trimmed.slice(0, eqIdx)) : trimmed;
  const defaultTokens = eqIdx >= 0 ? trimTokenSlice(trimmed.slice(eqIdx + 1)) : null;

  const colonIdx = findTopLevelPunctOrOp(headTokens, ":");
  const nameTokens = colonIdx >= 0 ? trimTokenSlice(headTokens.slice(0, colonIdx)) : headTokens;
  const existingTypeTokens = colonIdx >= 0 ? trimTokenSlice(headTokens.slice(colonIdx + 1)) : null;

  const rawName = tokensToRaw(nameTokens);
  const cleanName = rawName.replace(/^\*+/, "");

  // Never alter parameter if it contains comments or non-simple multiline whitespace
  if (!isProtectedLiteralText(trimmed) || rawName.includes("\n")) {
    return tokensToRaw(trimmed);
  }

  const defaultStr = defaultTokens ? tokensToRaw(defaultTokens) : null;

  if (mode === "concise") {
    if (defaultStr !== null) {
      return `${rawName}=${defaultStr}`;
    }
    return rawName;
  }

  // mode === "typed"
  if (rawName === "/" || rawName === "*") {
    return rawName;
  }
  const isVarArg = rawName.startsWith("*");
  const isSelfOrCls = rawName === "self" || rawName === "cls";
  const hintedType = fnHint?.params?.[rawName] ?? fnHint?.params?.[cleanName];

  let typeStr = existingTypeTokens ? tokensToRaw(existingTypeTokens) : hintedType;
  if (!typeStr && !isSelfOrCls && !isVarArg) {
    typeStr = defaultTokens ? inferTypeFromDefault(defaultTokens) : "object";
  }

  if (typeStr) {
    if (defaultStr !== null) {
      return `${rawName}: ${typeStr} = ${defaultStr}`;
    }
    return `${rawName}: ${typeStr}`;
  }

  return defaultStr !== null ? `${rawName}=${defaultStr}` : rawName;
}

function bodyHasNonEmptyReturn(tokens: PyToken[], colonPos: number): boolean {
  // Scan indented function body heuristically for `return <expr>`
  let i = colonPos + 1;
  while (i < tokens.length && tokens[i].kind === "whitespace" && !tokens[i].text.includes("\n")) {
    i++;
  }
  if (i >= tokens.length) return false;
  if (tokens[i].kind === "whitespace" && tokens[i].text.includes("\n")) {
    i++;
  } else {
    // Single-line def `def f(x): return x`
    for (let j = i; j < tokens.length; j++) {
      if (tokens[j].kind === "whitespace" && tokens[j].text.includes("\n")) break;
      if (tokens[j].kind === "keyword" && tokens[j].text === "return") {
        const next = nextNonWsIndex(tokens, j + 1);
        const nxt = tokens[next];
        if (nxt && !(nxt.kind === "keyword" && nxt.text === "None") && !nxt.text.includes("\n")) {
          return true;
        }
      }
    }
    return false;
  }

  // Multi-line body: find base indent of first non-empty line
  let baseIndent = 0;
  if (tokens[i - 1]?.kind === "whitespace") {
    const lastNl = tokens[i - 1].text.lastIndexOf("\n");
    if (lastNl >= 0) {
      baseIndent = tokens[i - 1].text.length - lastNl - 1;
    }
  }

  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.kind === "whitespace" && tok.text.includes("\n")) {
      const lastNl = tok.text.lastIndexOf("\n");
      const indent = tok.text.length - lastNl - 1;
      const next = tokens[i + 1];
      if (next && next.kind !== "whitespace" && next.kind !== "comment" && indent < baseIndent) {
        break;
      }
    }
    if (tok.kind === "keyword" && tok.text === "return") {
      const next = nextNonWsIndex(tokens, i + 1);
      const nxt = tokens[next];
      if (
        nxt &&
        !(nxt.kind === "whitespace" && nxt.text.includes("\n")) &&
        !(nxt.kind === "keyword" && nxt.text === "None") &&
        nxt.kind !== "comment"
      ) {
        return true;
      }
    }
    i++;
  }
  return false;
}

interface DefHeaderResult {
  replacement: string;
  endTokenIndex: number;
}

function tryRewriteDefHeader(
  tokens: PyToken[],
  defIdx: number,
  mode: StyleMode,
  hints?: StyleAnnotationHints,
): DefHeaderResult | null {
  const nameIdx = nextNonWsIndex(tokens, defIdx + 1);
  const nameTok = tokens[nameIdx];
  if (!nameTok || (nameTok.kind !== "ident" && nameTok.kind !== "builtin")) return null;

  const openParenIdx = nextNonWsIndex(tokens, nameIdx + 1);
  const openParenTok = tokens[openParenIdx];
  if (!openParenTok || openParenTok.kind !== "punct" || openParenTok.text !== "(") return null;

  let depth = 0;
  let closeParenIdx = -1;
  for (let i = openParenIdx; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.kind === "punct" && (tok.text === "(" || tok.text === "[" || tok.text === "{")) {
      depth++;
    } else if (tok.kind === "punct" && (tok.text === ")" || tok.text === "]" || tok.text === "}")) {
      depth--;
      if (depth === 0) {
        if (tok.text !== ")") return null;
        closeParenIdx = i;
        break;
      }
    }
  }
  if (closeParenIdx === -1) return null;

  // Look for optional `-> ReturnType` then `:`
  let colonIdx = -1;
  let retTypeStart = -1;
  let arrowIdx = -1;
  let braceDepth = 0;
  for (let i = closeParenIdx + 1; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.kind === "comment") return null;
    if (tok.kind === "whitespace" && tok.text.includes("\n") && braceDepth === 0) {
      return null;
    }
    if (tok.kind === "punct" && (tok.text === "(" || tok.text === "[" || tok.text === "{")) {
      braceDepth++;
      continue;
    }
    if (tok.kind === "punct" && (tok.text === ")" || tok.text === "]" || tok.text === "}")) {
      braceDepth = Math.max(0, braceDepth - 1);
      continue;
    }
    if (braceDepth === 0 && tok.kind === "operator" && tok.text === "->" && arrowIdx === -1) {
      arrowIdx = i;
      retTypeStart = i + 1;
      continue;
    }
    if (braceDepth === 0 && tok.kind === "punct" && tok.text === ":") {
      colonIdx = i;
      break;
    }
  }
  if (colonIdx === -1) return null;

  const innerParamTokens = tokens.slice(openParenIdx + 1, closeParenIdx);
  // Preserve multi-line signatures verbatim if they contain newlines or comments
  if (
    innerParamTokens.some(
      (t) => t.kind === "comment" || (t.kind === "whitespace" && t.text.includes("\n")),
    )
  ) {
    return null;
  }

  const fnName = nameTok.text;
  const fnHint = hints?.[fnName];
  const rawParams = splitTopLevelCommas(innerParamTokens);
  const formattedParams =
    trimTokenSlice(innerParamTokens).length === 0
      ? ""
      : rawParams.map((p) => formatParam(p, mode, fnHint)).join(", ");

  let returnSuffix = "";
  if (mode === "typed") {
    const existingRet =
      retTypeStart !== -1 ? tokensToRaw(trimTokenSlice(tokens.slice(retTypeStart, colonIdx))) : "";
    const retType =
      existingRet ||
      fnHint?.returns ||
      (bodyHasNonEmptyReturn(tokens, colonIdx) ? "object" : "None");
    returnSuffix = ` -> ${retType}`;
  }

  return {
    replacement: `def ${fnName}(${formattedParams})${returnSuffix}:`,
    endTokenIndex: colonIdx,
  };
}

function isDefAtLineStart(tokens: PyToken[], defIdx: number): boolean {
  let i = defIdx - 1;
  if (i < 0) return true;
  if (tokens[i].kind === "whitespace") {
    if (tokens[i].text.includes("\n")) return true;
    i--;
  }
  if (i < 0) return true;
  if (tokens[i].kind === "keyword" && tokens[i].text === "async") {
    const beforeAsync = i - 1;
    if (beforeAsync < 0) return true;
    return tokens[beforeAsync].kind === "whitespace" && tokens[beforeAsync].text.includes("\n");
  }
  return false;
}

/**
 * Toggles PEP-484 parameter and return type annotations (`concise` vs `typed`) on `def` signatures
 * while preserving strings, f-strings, triple quotes, raw strings, and `#` comments byte-for-byte.
 */
export function applyPythonStyle(
  code: string,
  mode: StyleMode,
  hints?: StyleAnnotationHints,
): string {
  const tokens = scanPython(code);
  const out: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.kind === "keyword" && tok.text === "def" && isDefAtLineStart(tokens, i)) {
      const rewritten = tryRewriteDefHeader(tokens, i, mode, hints);
      if (rewritten) {
        out.push(rewritten.replacement);
        i = rewritten.endTokenIndex;
        continue;
      }
    }
    out.push(tok.text);
  }

  return out.join("");
}

function splitTokensByLine(tokens: PyToken[]): PyToken[][] {
  const lines: PyToken[][] = [[]];
  for (const tok of tokens) {
    if (tok.kind === "whitespace" && tok.text.includes("\n")) {
      const parts = tok.text.split("\n");
      for (let i = 0; i < parts.length; i++) {
        if (parts[i].length > 0) {
          lines[lines.length - 1].push({
            kind: "whitespace",
            text: parts[i],
            start: tok.start,
            end: tok.end,
          });
        }
        if (i < parts.length - 1) {
          lines.push([]);
        }
      }
    } else {
      lines[lines.length - 1].push(tok);
    }
  }
  return lines;
}

function isUnaryPosition(prev: PyToken | null): boolean {
  if (!prev) return true;
  if (prev.kind === "operator" || prev.kind === "keyword") return true;
  if (prev.kind === "punct") {
    return prev.text === "(" || prev.text === "[" || prev.text === "{" || prev.text === "," || prev.text === ":";
  }
  return false;
}

function formatLineTokens(lineTokens: PyToken[]): string {
  // Trim trailing whitespace-only tokens unless line has a comment
  let end = lineTokens.length;
  while (end > 0 && lineTokens[end - 1].kind === "whitespace") {
    end--;
  }
  if (end === 0) return "";

  const leadingWs = lineTokens[0].kind === "whitespace" ? lineTokens[0].text : "";
  const body = lineTokens.slice(leadingWs ? 1 : 0, end);
  if (body.length === 0) return "";

  const bracketStack: string[] = [];
  const annotationColonStack: boolean[] = [];
  let result = leadingWs;
  let prevSig: PyToken | null = null;
  let prevOpWasUnary = false;
  let prevOpWasKwargEq = false;

  for (let i = 0; i < body.length; i++) {
    const tok = body[i];
    if (tok.kind === "whitespace") continue;
    const parenDepth = bracketStack.length;
    const topBracket = bracketStack[bracketStack.length - 1];
    const insideSliceBracket = topBracket === "[";
    const hasAnnotationColon = annotationColonStack[annotationColonStack.length - 1] ?? false;

    if (isProtectedToken(tok)) {
      if (prevSig) {
        if (tok.kind === "comment") {
          result += "  ";
        } else if (
          prevSig.kind === "keyword" ||
          (prevSig.kind === "operator" && !prevOpWasUnary && !prevOpWasKwargEq) ||
          prevSig.text === "," ||
          (prevSig.text === ":" && !insideSliceBracket) ||
          prevSig.text === ")" ||
          prevSig.text === "]" ||
          prevSig.text === "}"
        ) {
          result += " ";
        }
      }
      result += tok.text;
      prevSig = tok;
      prevOpWasUnary = false;
      prevOpWasKwargEq = false;
      continue;
    }

    if (tok.kind === "punct") {
      if (tok.text === "(" || tok.text === "[" || tok.text === "{") {
        if (
          prevSig &&
          (prevSig.kind === "keyword" ||
            (prevSig.kind === "operator" && !prevOpWasUnary && !prevOpWasKwargEq) ||
            prevSig.text === ",")
        ) {
          result += " ";
        }
        bracketStack.push(tok.text);
        annotationColonStack.push(false);
        result += tok.text;
      } else if (tok.text === ")" || tok.text === "]" || tok.text === "}") {
        bracketStack.pop();
        annotationColonStack.pop();
        result += tok.text;
      } else if (tok.text === "," || tok.text === ":" || tok.text === ";") {
        if (prevSig?.text === "," || prevSig?.text === ";") {
          result += " ";
        }
        if (tok.text === "," && annotationColonStack.length > 0) {
          annotationColonStack[annotationColonStack.length - 1] = false;
        } else if (tok.text === ":" && topBracket === "(" && annotationColonStack.length > 0) {
          annotationColonStack[annotationColonStack.length - 1] = true;
        }
        result += tok.text;
      } else {
        result += tok.text;
      }
      prevSig = tok;
      prevOpWasUnary = false;
      prevOpWasKwargEq = false;
      continue;
    }

    if (tok.kind === "operator") {
      const isUnary = UNARY_CAPABLE_OPS.has(tok.text) && isUnaryPosition(prevSig);
      const isKwargEq =
        tok.text === "=" &&
        parenDepth > 0 &&
        topBracket === "(" &&
        !hasAnnotationColon &&
        prevSig !== null &&
        (prevSig.kind === "ident" || prevSig.kind === "builtin");

      if (isUnary) {
        if (
          prevSig &&
          (prevSig.kind === "keyword" ||
            prevSig.text === "," ||
            prevSig.text === ":" ||
            (prevSig.kind === "operator" && prevSig.text !== tok.text && !prevOpWasKwargEq))
        ) {
          result += " ";
        }
        result += tok.text;
      } else if (isKwargEq) {
        result += tok.text;
      } else if (BINARY_SPACING_OPS.has(tok.text)) {
        if (prevSig) result += " ";
        result += tok.text;
      } else {
        result += tok.text;
      }
      prevSig = tok;
      prevOpWasUnary = isUnary;
      prevOpWasKwargEq = isKwargEq;
      continue;
    }

    // keyword / builtin / ident / number / decorator / unknown
    if (prevSig) {
      if (prevSig.kind === "punct") {
        if (
          prevSig.text === "," ||
          prevSig.text === ";" ||
          (prevSig.text === ":" && !insideSliceBracket) ||
          ((prevSig.text === ")" || prevSig.text === "]" || prevSig.text === "}") &&
            (tok.kind === "keyword" ||
              tok.kind === "builtin" ||
              tok.kind === "ident" ||
              tok.kind === "number"))
        ) {
          result += " ";
        }
      } else if (prevSig.kind === "operator") {
        if (!prevOpWasUnary && !prevOpWasKwargEq) {
          result += " ";
        }
      } else {
        result += " ";
      }
    }
    result += tok.text;
    prevSig = tok;
    prevOpWasUnary = false;
    prevOpWasKwargEq = false;
  }

  return result;
}

/**
 * Formats Python spacing outside literals and comments while preserving strings,
 * f-strings, triple quotes, raw strings, and `#` comments byte-for-byte.
 */
export function formatPython(code: string): string {
  const tokens = scanPython(code);
  const trailingNewline = code.endsWith("\n");
  const lines = splitTokensByLine(tokens);
  const formattedLines = lines.map((line) => formatLineTokens(line));
  let joined = formattedLines.join("\n");
  if (trailingNewline && !joined.endsWith("\n")) {
    joined += "\n";
  }
  return joined;
}
