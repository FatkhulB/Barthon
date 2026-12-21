"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckSquare,
  Lightbulb,
  Loader2,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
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
  leftCollapsed?: boolean;
  onToggleLeftPanel?: () => void;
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
  leftCollapsed = false,
  onToggleLeftPanel,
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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-transparent bg-[var(--color-card)] px-3 py-2 shadow-[0_0_0_1px_var(--color-border),0_4px_12px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center gap-1.5">
        {onToggleLeftPanel && (
          <button
            type="button"
            onClick={onToggleLeftPanel}
            aria-label={leftCollapsed ? "Tampilkan panel Dataset & Langkah" : "Sembunyikan panel Dataset & Langkah"}
            aria-pressed={!leftCollapsed}
            className="hidden min-h-9 items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)] lg:inline-flex"
          >
            {leftCollapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5 text-[var(--color-muted-foreground)]" aria-hidden="true" />
            )}
            <span>Langkah</span>
          </button>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onRun}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 text-xs font-bold text-[var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50 sm:min-h-9"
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
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-3.5 text-xs font-bold text-[var(--color-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50 sm:min-h-9"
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
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-semibold hover:bg-[var(--color-muted)] disabled:opacity-50 sm:min-h-9"
        >
          <ScanSearch className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span className="hidden sm:inline">X-Ray</span>
        </button>

        <button
          type="button"
          onClick={onCycleF4}
          title="Siklus pola Pythonic (F4)"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-semibold hover:bg-[var(--color-muted)] sm:min-h-9"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
          <span>F4</span>
        </button>

        {onHint && (
          <button
            type="button"
            onClick={onHint}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 text-xs font-semibold hover:bg-[var(--color-muted)] sm:min-h-9"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            <span className="hidden sm:inline">Petunjuk</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex",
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

        <div ref={moreRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-label="Alat lainnya"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-3 text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)] sm:min-h-9"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Lainnya</span>
          </button>

          {moreOpen && (
            <div
              role="menu"
              aria-label="Alat editor lainnya"
              className="absolute right-0 z-30 mt-2 w-56 overflow-y-auto overscroll-contain rounded-2xl border border-transparent bg-[var(--color-card)] p-1.5 shadow-[0_0_0_1px_var(--color-border),0_12px_28px_rgba(15,23,42,0.18)]"
            >
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={styleMode === "typed"}
                onClick={() => {
                  onToggleStyleMode();
                  setMoreOpen(false);
                }}
                className="flex min-h-[40px] w-full items-center justify-between rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
              >
                <span>Gaya Typed (PEP-484)</span>
                <span className="text-[10px] font-bold text-[var(--color-primary)]">
                  {styleMode === "typed" ? "Aktif" : "Mati"}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onFormat();
                  setMoreOpen(false);
                }}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                Rapikan Kode
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={!canUndo}
                onClick={() => {
                  onUndo();
                  setMoreOpen(false);
                }}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)] disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={!canRedo}
                onClick={() => {
                  onRedo();
                  setMoreOpen(false);
                }}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-foreground)] hover:bg-[var(--color-muted)] disabled:opacity-40"
              >
                <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Redo
              </button>

              <div className="my-1 border-t border-[var(--color-border)]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onReset();
                  setMoreOpen(false);
                }}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-[var(--color-destructive)] hover:bg-[var(--color-muted)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Kode
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
