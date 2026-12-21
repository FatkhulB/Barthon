"use client";

import React from "react";
import Link from "next/link";
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  Loader2,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import type { MissionBranchSpec, MissionSpec } from "@/lib/catalog";
import { formatChapterNumber } from "@/lib/learning/chapter-labels";
import type { LessonPositionInfo } from "@/lib/learning/lesson-position";
import { cn } from "@/lib/utils";

interface StudioMissionHeaderProps {
  mission: MissionSpec;
  title: string;
  subtitle: string;
  mode: "tutorial" | "challenge";
  branches: MissionBranchSpec[];
  activeBranchId?: string;
  bestStars: number;
  lessonPosition?: LessonPositionInfo | null;
  progressRatio?: number;
  checking?: boolean;
  onCheck?: () => void;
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
  lessonPosition,
  progressRatio = 0,
  checking = false,
  onCheck,
  onModeChange,
  onBranchChange,
}: StudioMissionHeaderProps) {
  const chapterNum = lessonPosition?.chapterNumber ?? formatChapterNumber(mission.tier);
  const missionNum = lessonPosition?.missionNumberInChapter;
  const pct = Math.max(0, Math.min(100, Math.round(progressRatio * 100)));

  return (
    <header className="rounded-2xl border border-transparent bg-[var(--color-card)] p-3 shadow-[0_0_0_1px_var(--color-border),0_4px_14px_rgba(15,23,42,0.05)] sm:p-4">
      <div className="flex flex-col gap-2 md:flex-row md:flex-nowrap md:items-center md:gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/tracks"
            aria-label="Kembali ke peta belajar"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)] sm:min-h-9 sm:min-w-9"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Link>

          {/* Breadcrumb & prev/next chevrons */}
          <div className="flex min-w-0 flex-1 items-center justify-between gap-1 md:flex-none md:justify-start">
            {lessonPosition?.prevHref ? (
              <Link
                href={lessonPosition.prevHref}
                aria-label="Misi sebelumnya"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-foreground)] hover:border-[var(--color-primary)] sm:min-h-9 sm:min-w-9"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)]/50 text-[var(--color-muted-foreground)]/40 sm:min-h-9 sm:min-w-9">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <span className="tabular-cell whitespace-nowrap px-1.5 text-xs font-bold text-[var(--color-primary)]">
              Bab {chapterNum}
              {missionNum ? ` › Misi ${missionNum}` : ` · ${mission.moduleCode}`}
            </span>
            {lessonPosition?.nextHref ? (
              <Link
                href={lessonPosition.nextHref}
                aria-label="Misi berikutnya"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] text-[var(--color-foreground)] hover:border-[var(--color-primary)] sm:min-h-9 sm:min-w-9"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)]/50 text-[var(--color-muted-foreground)]/40 sm:min-h-9 sm:min-w-9">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </div>
        </div>

        {/* Segmented progress bar */}
        <div
          role="progressbar"
          aria-label="Progres misi aktif"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="hidden h-2.5 min-w-[80px] flex-1 overflow-hidden rounded-full bg-[var(--color-muted)] md:block"
        >
          <div
            className="h-full rounded-full bg-[var(--color-primary)] transition-[width] duration-300"
            style={{ width: `${Math.max(pct, 6)}%` }}
          />
        </div>

        {/* Mode switch & primary Periksa CTA */}
        <div className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end">
          <div
            role="group"
            aria-label="Mode latihan"
            className="inline-flex shrink-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => onModeChange("tutorial")}
              aria-pressed={mode === "tutorial"}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 font-semibold sm:min-h-8",
                mode === "tutorial"
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tutorial</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange("challenge")}
              aria-pressed={mode === "challenge"}
              className={cn(
                "inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 font-semibold sm:min-h-8",
                mode === "challenge"
                  ? "bg-[var(--color-accent)] text-[var(--color-on-accent)]"
                  : "text-[var(--color-muted-foreground)]",
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tantangan</span>
            </button>
          </div>

          {onCheck && (
            <button
              type="button"
              disabled={checking}
              onClick={onCheck}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-4 text-xs font-bold text-[var(--color-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50 sm:min-h-9"
            >
              {checking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Periksa</span>
            </button>
          )}
        </div>
      </div>

      {/* Title, stars, and branch pills */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold tracking-tight text-[var(--color-foreground)] sm:text-lg">
              {title}
            </h1>
            {mission.isBoss && (
              <span className="rounded-full bg-[var(--color-accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--color-accent)]">
                Boss
              </span>
            )}
            <span className="inline-flex items-center gap-0.5" aria-label={`${bestStars} dari 3 bintang`}>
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
          <p className="text-xs text-[var(--color-muted-foreground)]">{subtitle}</p>
        </div>

        {branches.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih tingkat cabang">
            {branches.map((branch) => (
              <button
                key={branch.branchId}
                type="button"
                aria-pressed={activeBranchId === branch.branchId}
                onClick={() => onBranchChange(branch.branchId)}
                className={cn(
                  "min-h-[36px] rounded-lg border px-2.5 text-[11px] font-semibold transition-colors",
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
      </div>
    </header>
  );
}
