"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { StepDebuggerResult } from "@/lib/python";
import { VariablesWatch } from "@/components/studio";

export function EngineDebuggerPanel({ result }: { result: StepDebuggerResult }) {
  const [idx, setIdx] = useState(0);
  const steps = result.steps;
  const safeIdx = steps.length > 0 ? Math.max(0, Math.min(idx, steps.length - 1)) : 0;
  const step = steps[safeIdx];

  return (
    <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="tabular-cell font-bold text-[var(--color-primary)]">
          Langkah {steps.length > 0 ? safeIdx + 1 : 0} / {steps.length}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeIdx <= 0}
            onClick={() => setIdx((n) => Math.max(0, n - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2.5 py-1 font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Prev
          </button>
          <button
            type="button"
            disabled={safeIdx >= steps.length - 1}
            onClick={() => setIdx((n) => Math.min(steps.length - 1, n + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2.5 py-1 font-semibold disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        type="range"
        aria-label="Langkah debugger CPython"
        min={0}
        max={Math.max(0, steps.length - 1)}
        value={safeIdx}
        onChange={(e) => setIdx(Number(e.target.value))}
        className="w-full accent-[var(--color-primary)]"
      />

      {step && (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs">
            <div className="tabular-cell mb-1 text-[11px] font-semibold text-[var(--color-muted-foreground)]">
              Baris {step.line} · {step.scopeName} ({step.event})
            </div>
            <pre className="tabular-cell m-0 overflow-x-auto font-medium">{step.codeLine}</pre>
          </div>
          <VariablesWatch variables={step.locals} changedKeys={step.changedKeys} />
        </div>
      )}

      {!result.ok && (
        <p className="text-xs font-semibold text-[var(--color-destructive)]">
          Exception: {result.error.type} — {result.error.message}
        </p>
      )}
    </div>
  );
}
