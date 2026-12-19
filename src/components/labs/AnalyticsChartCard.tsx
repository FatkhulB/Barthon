"use client";

import React, { useState } from "react";
import { BarChart3, Table2 } from "lucide-react";
import type { DataFramePreview } from "@/lib/python";
import { DataFrameGrid } from "@/components/studio";

export function AnalyticsChartCard({ dataframe }: { dataframe: DataFramePreview }) {
  const [showTable, setShowTable] = useState(false);
  const labelCol = dataframe.columns[0];
  const metricCol =
    dataframe.columns.slice(1).find((col) =>
      dataframe.rows.some((r) => typeof r[col] === "number" && Number.isFinite(r[col] as number)),
    ) ?? dataframe.columns[1];

  const bars = labelCol && metricCol
    ? dataframe.rows.slice(0, 10).map((row) => ({
        label: String(row[labelCol] ?? "—"),
        value: Number(row[metricCol] ?? 0) || 0,
      }))
    : [];
  const maxVal = Math.max(1, ...bars.map((b) => Math.abs(b.value)));

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[var(--color-foreground)]">
          Visualisasi Hasil {metricCol ? `(${metricCol})` : ""}
        </span>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1 text-xs font-semibold hover:bg-[var(--color-muted)]"
        >
          {showTable ? (
            <>
              <BarChart3 className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              Grafik
            </>
          ) : (
            <>
              <Table2 className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              Tabel
            </>
          )}
        </button>
      </div>

      {showTable || bars.length === 0 ? (
        <DataFrameGrid dataframe={dataframe} />
      ) : (
        <div className="space-y-2" role="img" aria-label={`Grafik batang ${metricCol} berdasarkan ${labelCol}`}>
          {bars.map((bar, idx) => (
            <div key={`${bar.label}-${idx}`} className="grid grid-cols-[120px_minmax(0,1fr)_80px] items-center gap-2 text-xs">
              <span className="truncate font-medium text-[var(--color-foreground)]">{bar.label}</span>
              <div className="h-5 overflow-hidden rounded bg-[var(--color-muted)]">
                <div
                  className="h-full rounded bg-[var(--color-primary)]"
                  style={{ width: `${Math.max(2, (Math.abs(bar.value) / maxVal) * 100)}%` }}
                />
              </div>
              <span className="tabular-cell text-right font-semibold text-[var(--color-muted-foreground)]">
                {bar.value.toLocaleString("id-ID", { maximumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
