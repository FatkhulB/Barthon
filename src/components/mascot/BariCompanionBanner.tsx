"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { BariMascot } from "./BariSvg";
import { type BariMood, DEFAULT_TIPS_ID } from "./bari-types";

/**
 * Interactive speech-bubble companion banner powered by BariMascot.
 */
export function BariCompanionBanner({
  mood = "idle",
  title,
  message,
  tips = DEFAULT_TIPS_ID,
  compact = false,
  className,
}: {
  mood?: BariMood;
  title?: string;
  message: string;
  tips?: string[];
  compact?: boolean;
  className?: string;
}) {
  const [tipIdx, setTipIdx] = useState<number | null>(null);
  const shownMessage =
    tipIdx !== null && tips.length > 0 ? tips[tipIdx % tips.length] : message;

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] transition-colors",
        compact ? "p-2.5" : "p-3.5",
        mood === "celebrating" &&
          "border-[var(--color-success)]/50 bg-[var(--color-success)]/8",
        mood === "encouraging" &&
          "border-[var(--color-warning)]/50 bg-[var(--color-warning)]/8",
        className
      )}
    >
      <BariMascot
        mood={mood}
        size={compact ? "sm" : "md"}
        onClick={() => setTipIdx((prev) => (prev === null ? 0 : prev + 1))}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wider text-[var(--color-primary)] uppercase">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{title ?? "Bari Coach"}</span>
          </span>
          {tipIdx !== null && (
            <button
              type="button"
              onClick={() => setTipIdx(null)}
              className="text-[10px] font-semibold text-[var(--color-muted-foreground)] underline"
            >
              kembali ke pesan
            </button>
          )}
        </div>
        <p
          className={cn(
            "mt-0.5 leading-relaxed text-[var(--color-foreground)]",
            compact ? "text-xs" : "text-xs sm:text-sm"
          )}
        >
          {shownMessage}
        </p>
      </div>
    </div>
  );
}
