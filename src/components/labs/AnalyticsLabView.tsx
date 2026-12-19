"use client";

import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Loader2, Play, Trash2 } from "lucide-react";
import { defaultCatalog } from "@/data";
import { useProgress } from "@/lib/progress";
import {
  runAnalytics,
  type AnalyticsConfig,
  type AnalyticsRunResult,
} from "@/lib/python";
import { DataFrameGrid } from "@/components/studio";
import { cn } from "@/lib/utils";
import { AnalyticsChartCard } from "./AnalyticsChartCard";
import { useLabEngine } from "./useLabEngine";

export function AnalyticsLabView() {
  const { record } = useProgress();
  const labs = useMemo(() => defaultCatalog.labs("analytics"), []);
  const [labId, setLabId] = useState(labs[0]?.id ?? "");
  const activeLab = labs.find((l) => l.id === labId) ?? labs[0];
  const dataset = useMemo(
    () => (activeLab ? defaultCatalog.dataset(activeLab.datasetId) : defaultCatalog.dataset("warung-kas")),
    [activeLab],
  );
  const [config, setConfig] = useState<AnalyticsConfig>(
    () =>
      activeLab?.analyticsConfig ?? {
        sourceVar: dataset.tables[0]?.name ?? "df",
        rows: [],
        values: [],
        filters: [],
      },
  );
  const [result, setResult] = useState<AnalyticsRunResult | null>(null);
  const [completed, setCompleted] = useState(false);
  const { busy, error, withEngine } = useLabEngine();

  const selectLab = (nextId: string) => {
    const next = labs.find((l) => l.id === nextId);
    if (!next) return;
    setLabId(next.id);
    if (next.analyticsConfig) setConfig(next.analyticsConfig);
    setResult(null);
    setCompleted(false);
  };

  const moveRow = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.rows.length) return;
    const next = [...config.rows];
    [next[idx], next[target]] = [next[target], next[idx]];
    setConfig({ ...config, rows: next });
  };

  const handleRun = async () => {
    if (!activeLab) return;
    const res = await withEngine(dataset, (engine) => runAnalytics(engine, config));
    if (res) {
      setResult(res);
      if (res.ok && !completed) {
        record({ type: "lab_completed", labId: activeLab.id });
        setCompleted(true);
      }
    }
  };

  if (!activeLab) return null;
  const availableCols = dataset.tables[0]?.columns.map((c) => c.name) ?? [];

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
          <button
            type="button"
            disabled={busy}
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            Jalankan Analisis (+25 XP)
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs">
            <div className="mb-2 font-bold text-[var(--color-muted-foreground)] uppercase">
              Field-Zone: GroupBy Rows
            </div>
            <div className="space-y-1.5">
              {config.rows.map((col, idx) => (
                <div
                  key={`${col}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1.5"
                >
                  <span className="tabular-cell font-semibold">{col}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Geser ${col} ke atas`}
                      onClick={() => moveRow(idx, -1)}
                      className="rounded p-1 hover:bg-[var(--color-muted)]"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Geser ${col} ke bawah`}
                      onClick={() => moveRow(idx, 1)}
                      className="rounded p-1 hover:bg-[var(--color-muted)]"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus ${col}`}
                      onClick={() => setConfig({ ...config, rows: config.rows.filter((_, i) => i !== idx) })}
                      className="rounded p-1 text-[var(--color-destructive)] hover:bg-[var(--color-muted)]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs">
            <div className="mb-2 font-bold text-[var(--color-muted-foreground)] uppercase">
              Tambah Kolom ke Rows
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availableCols.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() =>
                    !config.rows.includes(col) && setConfig({ ...config, rows: [...config.rows, col] })
                  }
                  className="tabular-cell rounded-md border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--color-primary)]"
                >
                  + {col}
                </button>
              ))}
            </div>
          </div>
        </div>

        {completed && (
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-success)]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Lab selesai! +25 XP telah dicatat ke progres Anda.
          </div>
        )}
        {error && <p className="text-xs text-[var(--color-destructive)]">{error}</p>}
      </section>

      {result && (
        <div className="space-y-4">
          <pre className="tabular-cell m-0 overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 text-xs">
            {result.code}
          </pre>
          {result.ok && result.dataframe && (
            <>
              <AnalyticsChartCard dataframe={result.dataframe} />
              <DataFrameGrid dataframe={result.dataframe} />
            </>
          )}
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
