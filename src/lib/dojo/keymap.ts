const MODIFIER_ORDER = ["ctrl", "meta", "alt", "shift"] as const;

export function normalizeKeyToken(raw: string): string {
  const lower = raw.trim().toLowerCase();
  if (lower === "control" || lower === "ctrl") return "ctrl";
  if (lower === "cmd" || lower === "command" || lower === "meta") return "meta";
  if (lower === "option" || lower === "alt") return "alt";
  if (lower === "shift") return "shift";
  if (lower === " ") return "space";
  return lower;
}

export function normalizeCombo(tokens: string[]): string {
  const mods = new Set<string>();
  const keys: string[] = [];
  for (const raw of tokens) {
    const tok = normalizeKeyToken(raw);
    if ((MODIFIER_ORDER as readonly string[]).includes(tok)) {
      mods.add(tok);
    } else if (tok) {
      keys.push(tok);
    }
  }
  const orderedMods = MODIFIER_ORDER.filter((m) => mods.has(m));
  return [...orderedMods, ...keys].join("+");
}

export function eventToComboTokens(e: {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  key: string;
}): string[] {
  const tokens: string[] = [];
  if (e.ctrlKey) tokens.push("ctrl");
  if (e.metaKey) tokens.push("meta");
  if (e.altKey) tokens.push("alt");
  if (e.shiftKey) tokens.push("shift");
  const k = e.key.toLowerCase();
  if (!["control", "meta", "alt", "shift"].includes(k)) {
    tokens.push(e.key);
  }
  return tokens;
}

export function matchKeyCombo(actual: string[], expected: string[]): boolean {
  return normalizeCombo(actual) === normalizeCombo(expected);
}
