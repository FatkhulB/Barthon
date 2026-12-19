"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass, ShieldCheck, Star } from "lucide-react";
import type { MissionBranchSpec, MissionSpec } from "@/lib/catalog";
import { cn } from "@/lib/utils";

interface StudioMissionHeaderProps {
  mission: MissionSpec;
  title: string;
  subtitle: string;
  mode: "tutorial" | "challenge";
  branches: MissionBranchSpec[];
  activeBranchId?: string;
  bestStars: number;
  onModeChange: (mode: "tutorial" | "challenge") => void;
  onBranchChange: (branchId: string) => void;
}

export function StudioMissionHeader({
  mission,
  title,
  subtitle,
  mode,
  branches,
  activeBranchId,
  bestStars,
  onModeChange,
  onBranchChange,
}: StudioMissionHeaderProps) {
  return (
    <header className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/tracks"
              className="inline-flex items-center gap-1 font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Jalur
            </Link>
            <span className="tabular-cell rounded-full bg-[var(--color-primary)]/12 px-2 py-0.5 font-bold text-[var(--color-primary)]">
              Tier {mission.tier} · {mission.moduleCode}
            </span>
            {mission.isBoss && (
              <span className="rounded-full bg-[var(--color-accent)]/15 px-2 py-0.5 font-bold text-[var(--color-accent)]">
                Boss Fight
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[var(--color-muted-foreground)]">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={cn(
                    "h-3.5 w-3.5",
                    n <= bestStars
                      ? "fill-[var(--color-accent)] text-[var(--color-accent)]"
                      : "text-[var(--color-border)]",
                  )}
                  aria-hidden="true"
                />
              ))}
            </span>
          </div>
          <h1 className="text-lg font-bold tracking-tight text-[var(--color-foreground)] sm:text-xl">
            {title}
          </h1>
          <p className="text-xs text-[var(--color-muted-foreground)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Mode latihan"
            className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => onModeChange("tutorial")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold",
                mode === "tutorial"
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Tutorial
            </button>
            <button
              type="button"
              onClick={() => onModeChange("challenge")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold",
                mode === "challenge"
                  ? "bg-[var(--color-accent)] text-[var(--color-on-accent)]"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Tantangan
            </button>
          </div>
        </div>
      </div>

      {branches.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--color-border)] pt-2.5">
          {branches.map((branch) => (
            <button
              key={branch.branchId}
              type="button"
              onClick={() => onBranchChange(branch.branchId)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                activeBranchId === branch.branchId
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]",
              )}
            >
              {branch.difficultyLabel}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
