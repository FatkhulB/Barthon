"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  ScanSearch,
  X,
} from "lucide-react";
import type { HeapGraphSnapshot, XRayResult } from "@/lib/python";
import { cn } from "@/lib/utils";
import { DataFrameGrid } from "./DataFrameGrid";
import { VariablesWatch } from "./VariablesWatch";

interface ExecutionXRayDrawerProps {
  open: boolean;
  xray?: XRayResult;
  heap?: HeapGraphSnapshot;
  stepIndex: number;
  resolveCopy: (key: string) => string;
  onStepChange: (index: number) => void;
  onClose: () => void;
}

export function ExecutionXRayDrawer({
  open,
  xray,
  heap,
  stepIndex,
  resolveCopy,
  onStepChange,
  onClose,
}: ExecutionXRayDrawerProps) {
  if (!open) return null;

  const steps = xray?.ok ? xray.steps : [];
  const safeIdx = steps.length > 0 ? Math.max(0, Math.min(stepIndex, steps.length - 1)) : 0;
  const activeStep = steps[safeIdx];

  return (
    <section
      aria-label="Execution X-Ray"
      className="rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-card)] p-4 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2.5">
        <div className="flex items-center gap-2">
          <ScanSearch className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[var(--color-foreground)]">
            Execution X-Ray (sys.settrace)
          </h3>
          {steps.length > 0 && (
            <span className="tabular-cell rounded-full bg-[var(--color-primary)]/12 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
              Langkah {safeIdx + 1} / {steps.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Execution X-Ray"
          className="rounded-md p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {!xray ? (
        <p className="text-xs text-[var(--color-muted-foreground)]">
          Klik tombol X-Ray atau tekan Ctrl/Cmd+Shift+E untuk menelusuri eksekusi baris demi baris.
        </p>
      ) : !xray.ok ? (
        <p className="text-xs text-[var(--color-destructive)]">
          {xray.error.type}: {xray.error.message}
        </p>
      ) : steps.length === 0 ? (
        <p className="text-xs text-[var(--color-muted-foreground)]">
          Tidak ada langkah trace yang terekam.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={safeIdx <= 0}
              onClick={() => onStepChange(safeIdx - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Mundur
            </button>
            <input
              type="range"
              aria-label="Scrubber langkah eksekusi"
              min={0}
              max={Math.max(0, steps.length - 1)}
              value={safeIdx}
              onChange={(e) => onStepChange(Number(e.target.value))}
              className="min-w-[140px] flex-1 accent-[var(--color-primary)]"
            />
            <button
              type="button"
              disabled={safeIdx >= steps.length - 1}
              onClick={() => onStepChange(safeIdx + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              Maju
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {activeStep && (
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="space-y-2">
                <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[var(--color-muted-foreground)]">
                    <span className="tabular-cell">
                      Baris {activeStep.line} · scope {activeStep.scopeName}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 uppercase",
                        activeStep.event === "exception"
                          ? "bg-[var(--color-destructive)]/15 text-[var(--color-destructive)]"
                          : "bg-[var(--color-primary)]/12 text-[var(--color-primary)]",
                      )}
                    >
                      {activeStep.event}
                    </span>
                  </div>
                  <pre className="tabular-cell m-0 overflow-x-auto text-xs font-medium text-[var(--color-foreground)]">
                    {activeStep.codeLine}
                  </pre>
                  <p className="mt-2 text-xs text-[var(--color-muted-foreground)]">
                    {resolveCopy(activeStep.explanationKey)}
                  </p>
                </div>

                {activeStep.stdoutDelta && (
                  <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/50 p-2.5">
                    <div className="text-[10px] font-bold text-[var(--color-muted-foreground)] uppercase">
                      Delta stdout
                    </div>
                    <pre className="tabular-cell m-0 mt-1 text-xs">{activeStep.stdoutDelta}</pre>
                  </div>
                )}

                {heap?.ok && heap.aliases.length > 0 && (
                  <div className="rounded-lg border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/8 p-2.5 text-xs">
                    <div className="mb-1 flex items-center gap-1 font-bold text-[var(--color-warning)]">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Aliasing Memori Terdeteksi ({heap.aliases.length})</span>
                    </div>
                    {heap.aliases.slice(0, 3).map((a) => (
                      <div key={a.objectId} className="tabular-cell text-[11px]">
                        {a.paths.join(" ≡ ")} ({a.typeName})
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <VariablesWatch
                  variables={activeStep.locals}
                  changedKeys={activeStep.changedKeys}
                />
                {activeStep.dataframePreview && (
                  <DataFrameGrid dataframe={activeStep.dataframePreview} />
                )}
              </div>
            </div>
          )}

          {xray.truncated && (
            <p className="text-[11px] font-medium text-[var(--color-warning)]">
              Trace dibatasi pada {steps.length} langkah pertama agar browser tetap responsif.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
