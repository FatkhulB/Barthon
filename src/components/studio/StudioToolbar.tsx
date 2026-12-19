"use client";

import React from "react";
import {
  CheckSquare,
  Lightbulb,
  Loader2,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Undo2,
} from "lucide-react";
import type { StyleMode } from "@/lib/python";
import { cn } from "@/lib/utils";

interface StudioToolbarProps {
  status: "idle" | "running" | "grading" | "tracing";
  canUndo: boolean;
  canRedo: boolean;
  styleMode: StyleMode;
  hasGrading: boolean;
  engineReady: boolean;
  onRun: () => void;
  onCheck?: () => void;
  onFormat: () => void;
  onToggleStyleMode: () => void;
  onToggleXRay: () => void;
  onCycleF4: () => void;
  onHint?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
}

export function StudioToolbar({
  status,
  canUndo,
  canRedo,
  styleMode,
  hasGrading,
  engineReady,
  onRun,
  onCheck,
  onFormat,
  onToggleStyleMode,
  onToggleXRay,
  onCycleF4,
  onHint,
  onUndo,
  onRedo,
  onReset,
}: StudioToolbarProps) {
  const busy = status !== "idle";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={onRun}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-[var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {status === "running" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Jalankan</span>
        </button>

        {hasGrading && onCheck && (
          <button
            type="button"
            disabled={busy}
            onClick={onCheck}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--color-accent)] px-3 py-1.5 text-xs font-bold text-[var(--color-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {status === "grading" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Periksa</span>
          </button>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onToggleXRay}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--color-muted)] disabled:opacity-50"
        >
          <ScanSearch className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="hidden sm:inline">X-Ray</span>
        </button>

        <button
          type="button"
          onClick={onCycleF4}
          title="Siklus pola Pythonic (F4)"
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--color-muted)]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
          <span>F4</span>
        </button>

        {onHint && (
          <button
            type="button"
            onClick={onHint}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--color-muted)]"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            <span className="hidden sm:inline">Petunjuk</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "hidden items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex",
            engineReady
              ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-[var(--color-success)]"
              : "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-muted-foreground)]",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              engineReady ? "bg-[var(--color-success)]" : "bg-[var(--color-muted-foreground)]",
            )}
          />
          {engineReady ? "CPython siap" : "Memuat WASM…"}
        </span>

        <button
          type="button"
          onClick={onToggleStyleMode}
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1.5 text-[11px] font-semibold hover:bg-[var(--color-muted)]"
          title="Ubah gaya format Python"
        >
          {styleMode === "typed" ? "Typed" : "Concise"}
        </button>

        <button
          type="button"
          onClick={onFormat}
          aria-label="Rapikan kode Python"
          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1.5 text-xs hover:bg-[var(--color-muted)]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Undo"
          className="inline-flex min-h-9 items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1.5 disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="Redo"
          className="inline-flex min-h-9 items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1.5 disabled:opacity-40"
        >
          <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onReset}
          aria-label="Reset kode"
          className="inline-flex min-h-9 items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1.5 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
