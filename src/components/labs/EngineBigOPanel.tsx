"use client";

import React from "react";
import { Gauge } from "lucide-react";
import type { ComplexityComparisonResult } from "@/lib/python";

export function EngineBigOPanel({ result }: { result: ComplexityComparisonResult }) {
  if (!result.ok) {
    return (
      <p className="rounded-lg border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/8 p-3 text-xs text-[var(--color-destructive)]">
        {result.error.type}: {result.error.message}
      </p>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-primary)]">
          <Gauge className="h-4 w-4" aria-hidden="true" />
          Speedup Maksimum: {result.maxSpeedup.toFixed(1)}×
        </span>
        <span className="tabular-cell text-[var(--color-muted-foreground)]">
          Pertumbuhan Lambat: {result.slowGrowthRatio.toFixed(2)}× · Cepat:{" "}
          {result.fastGrowthRatio.toFixed(2)}×
        </span>
      </div>

      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-[var(--color-header-surface)] text-[11px] text-[var(--color-muted-foreground)]">
          <tr>
            <th className="border-b border-[var(--color-border)] px-3 py-2 font-semibold">Ukuran N</th>
            <th className="border-b border-[var(--color-border)] px-3 py-2 text-right font-semibold">Lambat (ms)</th>
            <th className="border-b border-[var(--color-border)] px-3 py-2 text-right font-semibold">Cepat (ms)</th>
            <th className="border-b border-[var(--color-border)] px-3 py-2 text-right font-semibold">Speedup</th>
          </tr>
        </thead>
        <tbody>
          {result.points.map((pt) => (
            <tr key={pt.size} className="border-b border-[var(--color-border)] last:border-b-0">
              <td className="tabular-cell px-3 py-2 font-bold">{pt.size}</td>
              <td className="tabular-cell px-3 py-2 text-right text-[var(--color-destructive)]">
                {pt.slowMs.toFixed(2)}
              </td>
              <td className="tabular-cell px-3 py-2 text-right text-[var(--color-success)]">
                {pt.fastMs.toFixed(2)}
              </td>
              <td className="tabular-cell px-3 py-2 text-right font-bold text-[var(--color-primary)]">
                {pt.speedup.toFixed(1)}×
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
