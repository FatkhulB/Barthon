"use client";

import React from "react";
import { CornerDownLeft, Delete, RefreshCw } from "lucide-react";

interface MobileSnippetDeckProps {
  suggestedTokens?: string[];
  onInsertToken: (token: string) => void;
  onBackspace: () => void;
  onCycleF4: () => void;
  onRun: () => void;
}

const DEFAULT_CHIPS = [
  "def ",
  "return ",
  "for ",
  "in ",
  "if ",
  "is None",
  ":",
  "()",
  "[]",
  "print(",
  ".groupby(",
  ".merge(",
];

export function MobileSnippetDeck({
  suggestedTokens = [],
  onInsertToken,
  onBackspace,
  onCycleF4,
  onRun,
}: MobileSnippetDeckProps) {
  const chips = Array.from(new Set([...suggestedTokens, ...DEFAULT_CHIPS]));

  return (
    <div
      aria-label="Mobile Python Snippet Deck"
      className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-card)] px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => onInsertToken(chip)}
              className="tabular-cell min-h-11 min-w-11 shrink-0 rounded-lg border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-3 text-xs font-bold text-[var(--color-primary)] active:bg-[var(--color-primary)] active:text-[var(--color-on-primary)]"
            >
              {chip.trim() || chip}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onCycleF4}
          aria-label="Siklus F4"
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] text-[var(--color-on-accent)]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onBackspace}
          aria-label="Hapus karakter"
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--color-input-border)] bg-[var(--color-muted)] text-[var(--color-foreground)]"
        >
          <Delete className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onRun}
          aria-label="Jalankan Python"
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)]"
        >
          <CornerDownLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
