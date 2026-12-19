"use client";

import React, { useState } from "react";
import { Grid3X3, Table2 } from "lucide-react";
import type { SensitivityGridResult } from "@/lib/python";

export function SensitivityHeatmap({ result }: { result: SensitivityGridResult }) {
  const [showTable, setShowTable] = useState(false);

  if (!result.ok) {
    return (
      <p className="rounded-lg border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/8 p-3 text-xs text-[var(--color-destructive)]">
        {result.error.type}: {result.error.message}
      </p>
    );
  }

  const minVal = result.min ?? 0;
  const maxVal = result.max ?? 1;
  const span = Math.max(0.0001, maxVal - minVal);

  return (
    <div className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold">
          Heatmap Sensitivitas 2D ({result.rowParam} × {result.colParam})
        </span>
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2.5 py-1 text-xs font-semibold"
        >
          {showTable ? (
            <>
              <Grid3X3 className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              Heatmap
            </>
          ) : (
            <>
              <Table2 className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
              Tabel Aksesibel
            </>
          )}
        </button>
      </div>

      <div className="overflow-auto">
        <table className="w-full border-collapse text-center text-xs">
          <thead>
            <tr>
              <th className="tabular-cell border border-[var(--color-border)] bg-[var(--color-header-surface)] px-2 py-1.5 text-[11px] font-semibold">
                {result.rowParam} \ {result.colParam}
              </th>
              {result.colValues.map((cv) => (
                <th
                  key={cv}
                  className="tabular-cell border border-[var(--color-border)] bg-[var(--color-header-surface)] px-2 py-1.5 text-[11px] font-semibold"
                >
                  {cv}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rowValues.map((rv, ri) => (
              <tr key={rv}>
                <th className="tabular-cell border border-[var(--color-border)] bg-[var(--color-header-surface)] px-2 py-1.5 text-[11px] font-semibold">
                  {rv}
                </th>
                {result.colValues.map((cv, ci) => {
                  const val = result.matrix[ri]?.[ci] ?? null;
                  const ratio = val === null ? 0 : (val - minVal) / span;
                  const bgStyle = showTable
                    ? undefined
                    : {
                        backgroundColor:
                          val === null
                            ? "var(--color-muted)"
                            : `color-mix(in srgb, var(--color-primary) ${Math.round(12 + ratio * 55)}%, transparent)`,
                      };
                  return (
                    <td
                      key={`${rv}-${cv}`}
                      style={bgStyle}
                      className="tabular-cell border border-[var(--color-border)] px-2 py-2 font-semibold text-[var(--color-foreground)]"
                    >
                      {val === null ? "NaN" : val.toLocaleString("id-ID", { maximumFractionDigits: 2 })}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
