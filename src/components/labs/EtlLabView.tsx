"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Play, RefreshCw } from "lucide-react";
import { defaultCatalog } from "@/data";
import { useProgress } from "@/lib/progress";
import {
  runEtlPipeline,
  simulateMonth2Refresh,
  type EtlRunResult,
} from "@/lib/python";
import { DataFrameGrid } from "@/components/studio";
import { cn } from "@/lib/utils";
import { useLabEngine } from "./useLabEngine";

export function EtlLabView() {
  const { record } = useProgress();
  const labs = useMemo(() => defaultCatalog.labs("etl"), []);
  const [labId, setLabId] = useState(labs[0]?.id ?? "");
  const activeLab = labs.find((l) => l.id === labId) ?? labs[0];
  const dataset = useMemo(
    () => (activeLab ? defaultCatalog.dataset(activeLab.datasetId) : defaultCatalog.dataset("warung-kas")),
    [activeLab],
  );
  const steps = useMemo(() => activeLab?.etlSteps ?? [], [activeLab]);
  const [upToStep, setUpToStep] = useState(steps.length);
  const [result, setResult] = useState<EtlRunResult | null>(null);
  const [modeLabel, setModeLabel] = useState<"month1" | "month2">("month1");
  const [completed, setCompleted] = useState(false);
  const { busy, error, withEngine } = useLabEngine();

  const selectLab = (nextId: string) => {
    const next = labs.find((l) => l.id === nextId);
    if (!next) return;
    setLabId(next.id);
    setUpToStep(next.etlSteps?.length ?? 0);
    setResult(null);
    setCompleted(false);
  };

  const handleRun = async (stepLimit?: number) => {
    if (!activeLab) return;
    const sourceVar = activeLab.etlSource ?? dataset.tables[0]?.name ?? "df";
    const limit = stepLimit ?? upToStep;
    const res = await withEngine(dataset, (engine) =>
      runEtlPipeline(engine, sourceVar, steps, { upToStep: limit }),
    );
    if (res) {
      setModeLabel("month1");
      setResult(res);
      if (res.ok && !completed) {
        record({ type: "lab_completed", labId: activeLab.id });
        setCompleted(true);
      }
    }
  };

  const handleMonth2 = async () => {
    if (!activeLab || !activeLab.month2SetupCode) return;
    const sourceVar = activeLab.etlSource ?? dataset.tables[0]?.name ?? "df";
    const res = await withEngine(dataset, (engine) =>
      simulateMonth2Refresh(engine, sourceVar, steps, activeLab.month2SetupCode ?? ""),
    );
    if (res) {
      setModeLabel("month2");
      setResult(res);
      if (res.ok && !completed) {
        record({ type: "lab_completed", labId: activeLab.id });
        setCompleted(true);
      }
    }
  };

  if (!activeLab) return null;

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
            <h2 className="text-lg font-bold">{defaultCatalog.copy(activeLab.titleId)}</h2>
            <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
              {defaultCatalog.copy(activeLab.briefId)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              Jalankan Pipeline
            </button>
            {activeLab.month2SetupCode && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleMonth2()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-accent)] px-4 py-2 text-xs font-bold text-[var(--color-on-accent)] disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Simulasi Bulan-2
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs">
          <div className="flex items-center justify-between font-bold">
            <span>Applied Steps (Time-Travel)</span>
            <span className="tabular-cell text-[var(--color-primary)]">
              Langkah {Math.min(upToStep, steps.length)} / {steps.length}
            </span>
          </div>
          <input
            type="range"
            aria-label="Time-travel langkah ETL"
            min={0}
            max={steps.length}
            value={Math.min(upToStep, steps.length)}
            onChange={(e) => {
              const v = Number(e.target.value);
              setUpToStep(v);
            }}
            className="w-full accent-[var(--color-primary)]"
          />
          <ol className="grid gap-1.5 sm:grid-cols-2">
            {steps.map((step, idx) => (
              <li
                key={`${step.type}-${idx}`}
                className={cn(
                  "tabular-cell rounded-lg border px-2.5 py-1.5",
                  idx < upToStep
                    ? "border-[var(--color-primary)]/40 bg-[var(--color-primary)]/8 font-semibold"
                    : "border-[var(--color-border)] text-[var(--color-muted-foreground)]",
                )}
              >
                {idx + 1}. {step.type}
              </li>
            ))}
          </ol>
        </div>

        {completed && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-success)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ETL Lab selesai! +25 XP tercatat.
          </div>
        )}
        {error && <p className="text-xs text-[var(--color-destructive)]">{error}</p>}
      </section>

      {result && (
        <div className="space-y-3">
          <div className="text-xs font-bold text-[var(--color-primary)]">
            Hasil {modeLabel === "month2" ? "Refresh Bulan-2" : "Dataset Awal"}
          </div>
          <pre className="tabular-cell m-0 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 text-xs">
            {result.code}
          </pre>
          {result.ok && result.dataframe && <DataFrameGrid dataframe={result.dataframe} />}
          {!result.ok && (
            <p className="text-xs text-[var(--color-destructive)]">
              {result.error.type}: {result.error.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
