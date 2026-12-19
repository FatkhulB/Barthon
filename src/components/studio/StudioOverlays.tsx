"use client";

import React from "react";
import { Lightbulb, ShieldAlert } from "lucide-react";
import type { HintStage, SocraticHintOutput } from "@/lib/python";
import { RichInlineText } from "@/components/ui/RichInlineText";

interface StudioOverlaysProps {
  hintStage: 0 | HintStage;
  lastHint?: SocraticHintOutput;
  resolveCopy: (id: string, params?: Record<string, string | number | boolean>) => string;
  onRequestHint: (stage: HintStage) => void;
}

export function StudioOverlays({
  hintStage,
  lastHint,
  resolveCopy,
  onRequestHint,
}: StudioOverlaysProps) {
  if (!lastHint && hintStage === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/8 p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold text-[var(--color-accent)]">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <span>Sensei Socratic · Tahap {lastHint?.stage ?? hintStage} / 3</span>
        </div>
        <div className="flex items-center gap-1">
          {([1, 2, 3] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onRequestHint(s)}
              className="rounded border border-[var(--color-accent)]/40 bg-[var(--color-card)] px-2 py-0.5 text-[11px] font-semibold hover:bg-[var(--color-accent)] hover:text-[var(--color-on-accent)]"
            >
              Tahap {s}
            </button>
          ))}
        </div>
      </div>

      {lastHint && (
        <p className="mt-2 leading-relaxed text-[var(--color-foreground)]">
          <RichInlineText text={resolveCopy(lastHint.hintCode, lastHint.params)} />
        </p>
      )}

      {hintStage === 3 && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-warning)]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Petunjuk Tahap 3 aktif — skor percobaan ini maksimal ★2.</span>
        </div>
      )}
    </div>
  );
}
