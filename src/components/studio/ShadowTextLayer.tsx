"use client";

import React, { useMemo } from "react";
import { computeShadowOverlay } from "@/lib/studio";

interface ShadowTextLayerProps {
  currentCode: string;
  targetCode: string;
  enabled: boolean;
}

export function ShadowTextLayer({
  currentCode,
  targetCode,
  enabled,
}: ShadowTextLayerProps) {
  const overlay = useMemo(
    () => (enabled ? computeShadowOverlay(currentCode, targetCode) : null),
    [enabled, currentCode, targetCode],
  );

  if (
    !enabled ||
    !overlay ||
    overlay.complete ||
    (currentCode.trim().length > 0 && !targetCode.startsWith(currentCode))
  ) {
    return null;
  }

  return (
    <pre
      aria-hidden="true"
      className="tabular-cell m-0 px-3 py-3 font-mono text-[13px] leading-6 whitespace-pre select-none"
    >
      <span className="opacity-0">{overlay.matchedPrefix}</span>
      <span
        className={
          overlay.mismatchIndex !== null
            ? "rounded bg-[var(--color-destructive)]/15 text-[var(--color-destructive)]/70"
            : "text-[var(--color-muted-foreground)]/45"
        }
      >
        {overlay.remainingGhost}
      </span>
    </pre>
  );
}
