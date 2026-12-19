"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Play } from "lucide-react";
import { defaultCatalog } from "@/data";
import { useProgress } from "@/lib/progress";
import {
  buildSensitivityGrid,
  runComplexityComparison,
  runHeapLab,
  runStepDebugger,
  type ComplexityComparisonResult,
  type HeapLabResult,
  type SensitivityGridResult,
  type StepDebuggerResult,
} from "@/lib/python";
import { cn } from "@/lib/utils";
import { EngineBigOPanel } from "./EngineBigOPanel";
import { EngineDebuggerPanel } from "./EngineDebuggerPanel";
import { EngineHeapPanel } from "./EngineHeapPanel";
import { SensitivityHeatmap } from "./SensitivityHeatmap";
import { useLabEngine } from "./useLabEngine";

export function EngineLabView() {
  const { record } = useProgress();
  const labs = useMemo(() => defaultCatalog.labs("engine"), []);
  const [labId, setLabId] = useState(labs[0]?.id ?? "");
  const activeLab = labs.find((l) => l.id === labId) ?? labs[0];
  const dataset = useMemo(
    () => (activeLab ? defaultCatalog.dataset(activeLab.datasetId) : defaultCatalog.dataset("warung-kas")),
    [activeLab],
  );
  const [heapRes, setHeapRes] = useState<HeapLabResult | null>(null);
  const [dbgRes, setDbgRes] = useState<StepDebuggerResult | null>(null);
  const [bigORes, setBigORes] = useState<ComplexityComparisonResult | null>(null);
  const [sensRes, setSensRes] = useState<SensitivityGridResult | null>(null);
  const [completed, setCompleted] = useState(false);
  const { busy, error, withEngine } = useLabEngine();

  const selectLab = (nextId: string) => {
    setLabId(nextId);
    setHeapRes(null);
    setDbgRes(null);
    setBigORes(null);
    setSensRes(null);
    setCompleted(false);
  };

  const handleRun = async () => {
    if (!activeLab) return;
    await withEngine(dataset, async (engine) => {
      if (activeLab.engineSubtype === "heap" && activeLab.heapCode) {
        setHeapRes(await runHeapLab(engine, activeLab.heapCode));
      } else if (activeLab.engineSubtype === "debugger" && activeLab.debugCode) {
        setDbgRes(await runStepDebugger(engine, activeLab.debugCode));
      } else if (activeLab.sensitivityConfig) {
        setSensRes(await buildSensitivityGrid(engine, activeLab.sensitivityConfig));
      } else if (activeLab.benchmarkConfig) {
        const b = activeLab.benchmarkConfig;
        setBigORes(await runComplexityComparison(engine, b.setup, b.slowCode, b.fastCode, b.sizes));
      }
      if (!completed) {
        record({ type: "lab_completed", labId: activeLab.id });
        setCompleted(true);
      }
    });
  };

  if (!activeLab) return null;
  const previewCode =
    activeLab.heapCode ??
    activeLab.debugCode ??
    activeLab.benchmarkConfig?.fastCode ??
    activeLab.sensitivityConfig?.formulaExpr ??
    "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {labs.map((lab) => (
          <button
            key={lab.id}
            type="button"
            onClick={() => selectLab(lab.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-semibold",
              lab.id === activeLab.id
                ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]",
            )}
          >
            {defaultCatalog.copy(lab.titleId)}
          </button>
        ))}
      </div>

      <section className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-[var(--color-accent)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-accent)] uppercase">
              {activeLab.sensitivityConfig ? "sensitivity" : activeLab.engineSubtype}
            </span>
            <h2 className="mt-1.5 text-lg font-bold">{defaultCatalog.copy(activeLab.titleId)}</h2>
            <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
              {defaultCatalog.copy(activeLab.briefId)}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRun()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            Jalankan Lab (+25 XP)
          </button>
        </div>

        {previewCode && (
          <pre className="tabular-cell m-0 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-4 text-xs leading-6">
            {previewCode}
          </pre>
        )}

        {completed && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-success)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Engine Lab selesai! +25 XP tercatat.
          </div>
        )}
        {error && <p className="text-xs text-[var(--color-destructive)]">{error}</p>}
      </section>

      {heapRes && <EngineHeapPanel result={heapRes} />}
      {dbgRes && <EngineDebuggerPanel result={dbgRes} />}
      {bigORes && <EngineBigOPanel result={bigORes} />}
      {sensRes && <SensitivityHeatmap result={sensRes} />}
    </div>
  );
}
