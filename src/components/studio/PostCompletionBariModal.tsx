"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, GitBranch, Shuffle, Star, X } from "lucide-react";
import type { MissionBranchSpec, MissionSpec } from "@/lib/catalog";
import { BariMascot } from "@/components/mascot/BariMascot";
import { CelebrationBurst } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

interface PostCompletionBariModalProps {
  open: boolean;
  stars: 0 | 1 | 2 | 3;
  mission: MissionSpec;
  branches: MissionBranchSpec[];
  nextMissionHref?: string;
  onClose: () => void;
  onRetryDynamic: () => void;
}

export function PostCompletionBariModal({
  open,
  stars,
  mission,
  branches,
  nextMissionHref,
  onClose,
  onRetryDynamic,
}: PostCompletionBariModalProps) {
  if (!open || stars === 0) return null;

  const mood = stars === 3 ? "celebrating" : stars === 2 ? "cheering" : "encouraging";
  const headline =
    stars === 3
      ? "Sempurna! Solusi Pythonic ★3!"
      : stars === 2
        ? "Bagus Sekali! Lulus ★2!"
        : "Berhasil Lulus ★1 — Bisa Lebih Rapi!";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ringkasan penyelesaian misi"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-2xl">
        <CelebrationBurst active={stars >= 2} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup ringkasan"
          className="absolute top-3 right-3 rounded-lg p-1.5 text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center">
          <BariMascot mood={mood} size="lg" />
          <div className="mt-3 flex items-center gap-1.5" aria-label={`Skor ${stars} dari 3 bintang`}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={cn(
                  "h-6 w-6",
                  n <= stars
                    ? "fill-[var(--color-accent)] text-[var(--color-accent)]"
                    : "text-[var(--color-border)]",
                )}
                aria-hidden="true"
              />
            ))}
          </div>
          <h3 className="mt-2 text-lg font-bold text-[var(--color-foreground)]">{headline}</h3>
          <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
            {mission.moduleCode} · Progres dan XP otomatis tersimpan di Local Sandbox.
          </p>
        </div>

        {branches.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--color-foreground)]">
              <GitBranch className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              <span>Latihan Cabang Penguasaan</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {branches.map((branch) => (
                <Link
                  key={branch.branchId}
                  href={`/learn/${mission.tier}/${mission.slug}?branch=${encodeURIComponent(branch.branchId)}`}
                  onClick={onClose}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-2 text-center text-xs font-semibold transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                  {branch.difficultyLabel}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onRetryDynamic();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--color-muted)]"
          >
            <Shuffle className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            Variasi Dinamis
          </button>

          {nextMissionHref && (
            <Link
              href={nextMissionHref}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-on-primary)] hover:opacity-90"
            >
              Misi Berikutnya
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
