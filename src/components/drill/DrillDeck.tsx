"use client";

import React, { useMemo, useState } from "react";
import { Eye, Flame, RotateCcw } from "lucide-react";
import { defaultCatalog } from "@/data";
import { useProgress, type FsrsQuality } from "@/lib/progress";
import { RichInlineText } from "@/components/ui/RichInlineText";

export function DrillDeck() {
  const { record } = useProgress();
  const cards = useMemo(() => defaultCatalog.drillCards(), []);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const card = cards[idx];
  const rate = (quality: FsrsQuality) => {
    if (!card) return;
    record({
      type: "drill_reviewed",
      eventId: `${card.id}-${Date.now()}`,
      conceptKey: card.conceptKey,
      quality,
    });
    setReviewedCount((n) => n + 1);
    setRevealed(false);
    setIdx((i) => (i + 1) % cards.length);
  };

  if (!card) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/12 px-3 py-1 font-bold text-[var(--color-primary)]">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          Kartu {idx + 1} / {cards.length} · Tier {card.tier}
        </span>
        <span className="tabular-cell font-semibold text-[var(--color-muted-foreground)]">
          Diulas sesi ini: {reviewedCount}
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
        <div className="mb-2 text-[11px] font-bold tracking-wide text-[var(--color-accent)] uppercase">
          {card.kind.replace("_", " ")} · {card.conceptKey}
        </div>
        <h2 className="text-base font-bold text-[var(--color-foreground)]">
          <RichInlineText text={defaultCatalog.copy(card.promptId)} />
        </h2>

        {card.codeSnippet && (
          <pre className="tabular-cell mt-4 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-4 text-xs leading-6">
            {card.codeSnippet}
          </pre>
        )}

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-[var(--color-on-primary)]"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Lihat Jawaban
          </button>
        ) : (
          <div className="mt-6 space-y-4 border-t border-[var(--color-border)] pt-4">
            <div className="rounded-xl border border-[var(--color-success)]/35 bg-[var(--color-success)]/8 p-4 text-xs">
              <div className="font-bold text-[var(--color-success)]">
                <RichInlineText text={defaultCatalog.copy(card.answerRevealId)} />
              </div>
              <p className="mt-1.5 leading-relaxed text-[var(--color-foreground)]">
                <RichInlineText text={defaultCatalog.copy(card.explanationId)} />
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { q: "wrong" as FsrsQuality, label: "Ulang", cls: "border-[var(--color-destructive)]/40 text-[var(--color-destructive)]" },
                  { q: "slow_correct" as FsrsQuality, label: "Sulit / Lambat", cls: "border-[var(--color-warning)]/40 text-[var(--color-warning)]" },
                  { q: "fast_correct" as FsrsQuality, label: "Cepat & Tepat", cls: "border-[var(--color-success)]/40 text-[var(--color-success)]" },
                ]
              ).map((btn) => (
                <button
                  key={btn.q}
                  type="button"
                  onClick={() => rate(btn.q)}
                  className={`rounded-lg border bg-[var(--color-sheet-surface)] px-3 py-2 text-xs font-bold hover:bg-[var(--color-muted)] ${btn.cls}`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setIdx(0);
            setRevealed(false);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Ulangi dari kartu 1
        </button>
      </div>
    </div>
  );
}
