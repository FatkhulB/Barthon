import { scanPython } from "./scanner";
import type { F4CycleResult, PyToken } from "./types";

const COLLECTION_OPEN_CYCLE: Record<string, { open: string; close: string }> = {
  "[": { open: "(", close: ")" },
  "(": { open: "{", close: "}" },
  "{": { open: "[", close: "]" },
};

const CONSTRUCTOR_CYCLE: Record<string, string> = {
  list: "tuple",
  tuple: "set",
  set: "list",
};

const MERGE_HOW_CYCLE: Record<string, string> = {
  inner: "left",
  left: "right",
  right: "outer",
  outer: "inner",
};

const NON_CALL_PREFIX_KEYWORDS = new Set([
  "return",
  "yield",
  "in",
  "if",
  "elif",
  "else",
  "and",
  "or",
  "not",
  "assert",
  "raise",
  "case",
]);

const SUBSCRIPT_PREFIX_KINDS = new Set(["ident", "builtin", "string", "fstring"]);
const SUBSCRIPT_PREFIX_CLOSE = new Set([")", "]", "}"]);

interface BracketPair {
  openIdx: number;
  closeIdx: number;
  open: "[" | "(" | "{";
}

function replaceSpan(
  code: string,
  start: number,
  end: number,
  replacement: string,
  cursor: number,
): string {
  void cursor;
  return code.slice(0, start) + replacement + code.slice(end);
}

function adjustCursor(cursor: number, start: number, oldEnd: number, newLen: number): number {
  const newEnd = start + newLen;
  if (cursor <= start) return cursor;
  if (cursor >= oldEnd) return cursor + (newLen - (oldEnd - start));
  return Math.min(cursor, newEnd);
}

function unquoteStringToken(text: string): { quote: string; inner: string } | null {
  if (text.length < 2) return null;
  const quote = text[text.length - 1];
  if ((quote !== '"' && quote !== "'") || text[0] !== quote) return null;
  if (text.startsWith(quote.repeat(3))) return null;
  return { quote, inner: text.slice(1, -1) };
}

function isSubscriptOrCall(prevTok: PyToken | undefined): boolean {
  if (!prevTok) return false;
  if (SUBSCRIPT_PREFIX_KINDS.has(prevTok.kind)) {
    return !NON_CALL_PREFIX_KEYWORDS.has(prevTok.text);
  }
  if (prevTok.kind === "punct" && SUBSCRIPT_PREFIX_CLOSE.has(prevTok.text)) {
    return true;
  }
  return false;
}

function isTupleOrGeneratorParen(sigTokens: PyToken[], openIdx: number, closeIdx: number): boolean {
  const prev = sigTokens[openIdx - 1];
  if (isSubscriptOrCall(prev)) return false;
  if (prev?.kind === "keyword" && !NON_CALL_PREFIX_KEYWORDS.has(prev.text)) return false;
  if (openIdx + 1 === closeIdx) return true;

  let depth = 0;
  for (let i = openIdx + 1; i < closeIdx; i++) {
    const t = sigTokens[i];
    if (t.kind === "punct" && (t.text === "(" || t.text === "[" || t.text === "{")) {
      depth++;
    } else if (t.kind === "punct" && (t.text === ")" || t.text === "]" || t.text === "}")) {
      depth--;
    } else if (depth === 0) {
      if (t.kind === "punct" && t.text === ",") return true;
      if (t.kind === "keyword" && t.text === "for") return true;
    }
  }
  return false;
}

function isSetOrCompBrace(sigTokens: PyToken[], openIdx: number, closeIdx: number): boolean {
  let depth = 0;
  for (let i = openIdx + 1; i < closeIdx; i++) {
    const t = sigTokens[i];
    if (t.kind === "punct" && (t.text === "(" || t.text === "[" || t.text === "{")) {
      depth++;
    } else if (t.kind === "punct" && (t.text === ")" || t.text === "]" || t.text === "}")) {
      depth--;
    } else if (depth === 0 && t.kind === "punct" && t.text === ":") {
      return false;
    }
  }
  return true;
}

function findCollectionPairs(sigTokens: PyToken[]): BracketPair[] {
  const stack: { idx: number; ch: "[" | "(" | "{" }[] = [];
  const pairs: BracketPair[] = [];
  const matchClose: Record<string, "[" | "(" | "{"> = { "]": "[", ")": "(", "}": "{" };

  for (let i = 0; i < sigTokens.length; i++) {
    const t = sigTokens[i];
    if (t.kind !== "punct") continue;
    if (t.text === "[" || t.text === "(" || t.text === "{") {
      stack.push({ idx: i, ch: t.text });
    } else if (t.text === "]" || t.text === ")" || t.text === "}") {
      const expected = matchClose[t.text];
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s].ch === expected) {
          const openEntry = stack[s];
          stack.length = s;
          pairs.push({ openIdx: openEntry.idx, closeIdx: i, open: openEntry.ch });
          break;
        }
      }
    }
  }

  return pairs.filter((p) => {
    if (p.open === "[") {
      return !isSubscriptOrCall(sigTokens[p.openIdx - 1]);
    }
    if (p.open === "(") {
      return isTupleOrGeneratorParen(sigTokens, p.openIdx, p.closeIdx);
    }
    return isSetOrCompBrace(sigTokens, p.openIdx, p.closeIdx);
  });
}

/**
 * Cycles the Pythonic construct at `cursor` using lossless `scanPython()` tokens:
 * - Collection delimiters `[...]` <-> `(...)` <-> `{...}` and `list(` <-> `tuple(` <-> `set(`
 * - Null checks `== None` -> `is None` -> `is not None`
 * - Merge join modes `how="inner"` -> `"left"` -> `"right"` -> `"outer"`
 * - Sort directions `reverse=False` <-> `True` / `ascending=True` <-> `False`
 *
 * Returns `null` inside `#` comments or non-target string literals.
 */
export function cycleF4(code: string, cursor: number): F4CycleResult | null {
  if (!code) return null;
  const clampedCursor = Math.max(0, Math.min(cursor, code.length));
  const tokens = scanPython(code);

  for (const tok of tokens) {
    if (tok.kind === "comment" && tok.start <= clampedCursor && clampedCursor <= tok.end) {
      return null;
    }
  }

  const sigTokens = tokens.filter((t) => t.kind !== "whitespace" && t.kind !== "comment");

  // 1. Null checks: == None -> is None -> is not None -> == None (and != None -> is not None)
  for (let i = 0; i < sigTokens.length - 1; i++) {
    const t0 = sigTokens[i];
    const t1 = sigTokens[i + 1];
    const t2 = sigTokens[i + 2];

    if (
      t0.kind === "keyword" &&
      t0.text === "is" &&
      t1.kind === "keyword" &&
      t1.text === "not" &&
      t2?.kind === "keyword" &&
      t2.text === "None"
    ) {
      if (t0.start <= clampedCursor && clampedCursor <= t2.end) {
        const rep = "== None";
        return {
          code: replaceSpan(code, t0.start, t2.end, rep, clampedCursor),
          cursor: adjustCursor(clampedCursor, t0.start, t2.end, rep.length),
          changed: "null_check",
        };
      }
    }

    if (t0.kind === "operator" && t0.text === "==" && t1.kind === "keyword" && t1.text === "None") {
      if (t0.start <= clampedCursor && clampedCursor <= t1.end) {
        const rep = "is None";
        return {
          code: replaceSpan(code, t0.start, t1.end, rep, clampedCursor),
          cursor: adjustCursor(clampedCursor, t0.start, t1.end, rep.length),
          changed: "null_check",
        };
      }
    }

    if (t0.kind === "operator" && t0.text === "!=" && t1.kind === "keyword" && t1.text === "None") {
      if (t0.start <= clampedCursor && clampedCursor <= t1.end) {
        const rep = "is not None";
        return {
          code: replaceSpan(code, t0.start, t1.end, rep, clampedCursor),
          cursor: adjustCursor(clampedCursor, t0.start, t1.end, rep.length),
          changed: "null_check",
        };
      }
    }

    if (t0.kind === "keyword" && t0.text === "is" && t1.kind === "keyword" && t1.text === "None") {
      if (t0.start <= clampedCursor && clampedCursor <= t1.end) {
        const rep = "is not None";
        return {
          code: replaceSpan(code, t0.start, t1.end, rep, clampedCursor),
          cursor: adjustCursor(clampedCursor, t0.start, t1.end, rep.length),
          changed: "null_check",
        };
      }
    }
  }

  // 2. Merge how: how="inner" -> "left" -> "right" -> "outer" -> "inner"
  for (let i = 0; i < sigTokens.length - 2; i++) {
    const t0 = sigTokens[i];
    const t1 = sigTokens[i + 1];
    const t2 = sigTokens[i + 2];
    if (
      t0.kind === "ident" &&
      t0.text === "how" &&
      t1.kind === "operator" &&
      t1.text === "=" &&
      t2.kind === "string"
    ) {
      if (t0.start <= clampedCursor && clampedCursor <= t2.end) {
        const parsed = unquoteStringToken(t2.text);
        const nextVal = parsed ? MERGE_HOW_CYCLE[parsed.inner] : undefined;
        if (parsed && nextVal) {
          const rep = `${parsed.quote}${nextVal}${parsed.quote}`;
          return {
            code: replaceSpan(code, t2.start, t2.end, rep, clampedCursor),
            cursor: adjustCursor(clampedCursor, t2.start, t2.end, rep.length),
            changed: "merge_how",
          };
        }
      }
    }
  }

  // 3. Reject cursor inside non-target string / fstring literals
  for (const tok of tokens) {
    if (
      (tok.kind === "string" || tok.kind === "fstring") &&
      tok.start < clampedCursor &&
      clampedCursor < tok.end
    ) {
      return null;
    }
  }

  // 4. Sort direction: reverse=False <-> True / ascending=True <-> False
  for (let i = 0; i < sigTokens.length - 2; i++) {
    const t0 = sigTokens[i];
    const t1 = sigTokens[i + 1];
    const t2 = sigTokens[i + 2];
    if (
      t0.kind === "ident" &&
      (t0.text === "reverse" || t0.text === "ascending") &&
      t1.kind === "operator" &&
      t1.text === "=" &&
      t2.kind === "keyword" &&
      (t2.text === "True" || t2.text === "False")
    ) {
      if (t0.start <= clampedCursor && clampedCursor <= t2.end) {
        const rep = t2.text === "True" ? "False" : "True";
        return {
          code: replaceSpan(code, t2.start, t2.end, rep, clampedCursor),
          cursor: adjustCursor(clampedCursor, t2.start, t2.end, rep.length),
          changed: "sort_dir",
        };
      }
    }
  }

  // 5. Collection constructors: list( <-> tuple( <-> set(
  for (let i = 0; i < sigTokens.length - 1; i++) {
    const t0 = sigTokens[i];
    const t1 = sigTokens[i + 1];
    if (
      t0.kind === "builtin" &&
      t0.text in CONSTRUCTOR_CYCLE &&
      t1.kind === "punct" &&
      t1.text === "("
    ) {
      if (t0.start <= clampedCursor && clampedCursor <= t1.end) {
        const rep = CONSTRUCTOR_CYCLE[t0.text];
        return {
          code: replaceSpan(code, t0.start, t0.end, rep, clampedCursor),
          cursor: adjustCursor(clampedCursor, t0.start, t0.end, rep.length),
          changed: "collection",
        };
      }
    }
  }

  // 6. Collection delimiters: [...] <-> (...) <-> {...}
  const pairs = findCollectionPairs(sigTokens);
  let bestPair: BracketPair | null = null;
  for (const pair of pairs) {
    const openTok = sigTokens[pair.openIdx];
    const closeTok = sigTokens[pair.closeIdx];
    if (openTok.start <= clampedCursor && clampedCursor <= closeTok.end) {
      if (
        !bestPair ||
        openTok.start >= sigTokens[bestPair.openIdx].start
      ) {
        bestPair = pair;
      }
    }
  }

  if (bestPair) {
    const openTok = sigTokens[bestPair.openIdx];
    const closeTok = sigTokens[bestPair.closeIdx];
    const nextDelims = COLLECTION_OPEN_CYCLE[bestPair.open];
    const nextCode =
      code.slice(0, openTok.start) +
      nextDelims.open +
      code.slice(openTok.end, closeTok.start) +
      nextDelims.close +
      code.slice(closeTok.end);
    return {
      code: nextCode,
      cursor: clampedCursor,
      changed: "collection",
    };
  }

  return null;
}
