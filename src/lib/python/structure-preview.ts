import { scanPython } from "./scanner";
import type { F4ChangeKind, StructurePreviewState } from "./types";

function detectCollectionType(snippet: string): "list" | "tuple" | "set" {
  const tokens = scanPython(snippet).filter(
    (t) => t.kind !== "whitespace" && t.kind !== "comment",
  );
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.kind === "builtin") {
      if (tok.text === "tuple") return "tuple";
      if (tok.text === "set") return "set";
      if (tok.text === "list") return "list";
    }
    if (tok.kind === "punct") {
      if (tok.text === "(") {
        const prev = tokens[i - 1];
        if (!prev || (prev.kind !== "ident" && prev.kind !== "builtin")) {
          return "tuple";
        }
      }
      if (tok.text === "{") return "set";
      if (tok.text === "[") {
        const prev = tokens[i - 1];
        if (!prev || (prev.kind !== "ident" && prev.kind !== "builtin")) {
          return "list";
        }
      }
    }
  }
  return "list";
}

function detectMergeHow(snippet: string): "inner" | "left" | "right" | "outer" {
  const tokens = scanPython(snippet).filter(
    (t) => t.kind !== "whitespace" && t.kind !== "comment",
  );
  for (let i = 0; i < tokens.length - 2; i++) {
    if (
      tokens[i].kind === "ident" &&
      tokens[i].text === "how" &&
      tokens[i + 1].text === "=" &&
      tokens[i + 2].kind === "string"
    ) {
      const inner = tokens[i + 2].text.slice(1, -1);
      if (inner === "left" || inner === "right" || inner === "outer" || inner === "inner") {
        return inner;
      }
    }
  }
  return "inner";
}

function detectNullMode(snippet: string): "is_none" | "is_not_none" | "eq_none" | "neq_none" {
  const tokens = scanPython(snippet).filter(
    (t) => t.kind !== "whitespace" && t.kind !== "comment",
  );
  for (let i = 0; i < tokens.length - 1; i++) {
    if (
      tokens[i].text === "is" &&
      tokens[i + 1].text === "not" &&
      tokens[i + 2]?.text === "None"
    ) {
      return "is_not_none";
    }
    if (tokens[i].text === "is" && tokens[i + 1].text === "None") {
      return "is_none";
    }
    if (tokens[i].text === "==" && tokens[i + 1].text === "None") {
      return "eq_none";
    }
    if (tokens[i].text === "!=" && tokens[i + 1].text === "None") {
      return "neq_none";
    }
  }
  return "is_none";
}

function detectSortDir(snippet: string): { param: "reverse" | "ascending"; direction: "asc" | "desc" } {
  const tokens = scanPython(snippet).filter(
    (t) => t.kind !== "whitespace" && t.kind !== "comment",
  );
  for (let i = 0; i < tokens.length - 2; i++) {
    const key = tokens[i].text;
    if ((key === "reverse" || key === "ascending") && tokens[i + 1].text === "=") {
      const val = tokens[i + 2].text;
      if (key === "reverse") {
        return { param: "reverse", direction: val === "True" ? "desc" : "asc" };
      }
      return { param: "ascending", direction: val === "False" ? "desc" : "asc" };
    }
  }
  return { param: "reverse", direction: "asc" };
}

function parseSlicePart(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isInteger(num) ? num : null;
}

function parseSliceSnippet(snippet: string): {
  start: number | null;
  stop: number | null;
  step: number | null;
  reversed: boolean;
  badgeKey: string;
} {
  const open = snippet.lastIndexOf("[");
  const close = snippet.lastIndexOf("]");
  const inside = open >= 0 && close > open ? snippet.slice(open + 1, close) : snippet;
  const parts = inside.split(":");
  const start = parseSlicePart(parts[0] ?? "");
  const stop = parseSlicePart(parts[1] ?? "");
  const step = parts.length >= 3 ? parseSlicePart(parts[2] ?? "") : null;
  const reversed = step !== null && step < 0;
  const badgeKey = reversed ? "slice.reverse" : step !== null ? "slice.step" : "slice.forward";
  return { start, stop, step, reversed, badgeKey };
}

/**
 * Produces structured visual preview metadata (Mutability / Venn / Null Check /
 * Sort Direction / Slice) for Studio's live visual panel with zero UI prose.
 */
export function previewStructureState(
  changed: F4ChangeKind | "slice",
  snippet: string,
): StructurePreviewState {
  if (changed === "slice") {
    return {
      kind: "slice",
      ...parseSliceSnippet(snippet),
    };
  }

  if (changed === "collection") {
    const collectionType = detectCollectionType(snippet);
    if (collectionType === "tuple") {
      return {
        kind: "mutability",
        collectionType,
        mutable: false,
        ordered: true,
        uniqueElements: false,
        badgeKey: "mutability.tuple_immutable",
      };
    }
    if (collectionType === "set") {
      return {
        kind: "mutability",
        collectionType,
        mutable: true,
        ordered: false,
        uniqueElements: true,
        badgeKey: "mutability.set_unique_mutable",
      };
    }
    return {
      kind: "mutability",
      collectionType: "list",
      mutable: true,
      ordered: true,
      uniqueElements: false,
      badgeKey: "mutability.list_mutable",
    };
  }

  if (changed === "merge_how") {
    const joinType = detectMergeHow(snippet);
    const regions = {
      leftOnly: joinType === "left" || joinType === "outer",
      intersection: true,
      rightOnly: joinType === "right" || joinType === "outer",
    };
    return {
      kind: "venn",
      joinType,
      regions,
      badgeKey: `venn.${joinType}`,
    };
  }

  if (changed === "null_check") {
    const mode = detectNullMode(snippet);
    return {
      kind: "null_check",
      mode,
      pythonic: mode === "is_none" || mode === "is_not_none",
      badgeKey: `null_check.${mode}`,
    };
  }

  const { param, direction } = detectSortDir(snippet);
  return {
    kind: "sort_dir",
    param,
    direction,
    badgeKey: `sort.${direction}`,
  };
}
