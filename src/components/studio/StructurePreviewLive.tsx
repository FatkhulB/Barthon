"use client";

import React from "react";
import { ArrowUpDown, GitMerge, ShieldCheck, Slice, Sparkles } from "lucide-react";
import type { StructurePreviewState } from "@/lib/python";
import { cn } from "@/lib/utils";

interface StructurePreviewLiveProps {
  preview: StructurePreviewState | null;
  resolveCopy: (key: string) => string;
}

export function StructurePreviewLive({ preview, resolveCopy }: StructurePreviewLiveProps) {
  if (!preview) return null;

  const badgeText = resolveCopy(preview.badgeKey);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-header-surface)] px-3 py-1.5 text-xs">
      {preview.kind === "mutability" && (
        <>
          <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
          <span className="tabular-cell font-bold text-[var(--color-primary)]">
            {preview.collectionType}
          </span>
          <span className="text-[var(--color-muted-foreground)]">
            {preview.mutable ? "Mutable" : "Immutable"} ·{" "}
            {preview.ordered ? "Terurut" : "Tak terurut"} ·{" "}
            {preview.uniqueElements ? "Unik" : "Boleh duplikat"}
          </span>
        </>
      )}

      {preview.kind === "venn" && (
        <>
          <GitMerge className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true">
            <circle
              cx="16"
              cy="12"
              r="9"
              fill={preview.regions.leftOnly ? "var(--color-primary)" : "transparent"}
              fillOpacity="0.45"
              stroke="var(--color-primary)"
              strokeWidth="1.5"
            />
            <circle
              cx="28"
              cy="12"
              r="9"
              fill={preview.regions.rightOnly ? "var(--color-accent)" : "transparent"}
              fillOpacity="0.45"
              stroke="var(--color-accent)"
              strokeWidth="1.5"
            />
            {preview.regions.intersection && (
              <ellipse
                cx="22"
                cy="12"
                rx="3.2"
                ry="6.6"
                fill="var(--color-success)"
                fillOpacity="0.7"
              />
            )}
          </svg>
          <span className="tabular-cell font-semibold uppercase">{preview.joinType}</span>
          <span className="text-[var(--color-muted-foreground)]">{badgeText}</span>
        </>
      )}

      {preview.kind === "null_check" && (
        <>
          <ShieldCheck
            className={cn(
              "h-3.5 w-3.5",
              preview.pythonic ? "text-[var(--color-success)]" : "text-[var(--color-warning)]",
            )}
            aria-hidden="true"
          />
          <span className="font-medium text-[var(--color-foreground)]">{badgeText}</span>
        </>
      )}

      {preview.kind === "sort_dir" && (
        <>
          <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="font-medium text-[var(--color-foreground)]">{badgeText}</span>
        </>
      )}

      {preview.kind === "slice" && (
        <>
          <Slice className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="tabular-cell font-semibold text-[var(--color-primary)]">
            [{preview.start ?? ""}:{preview.stop ?? ""}
            {preview.step !== null ? `:${preview.step}` : ""}]
          </span>
          <span className="text-[var(--color-muted-foreground)]">{badgeText}</span>
        </>
      )}
    </div>
  );
}
