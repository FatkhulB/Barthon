"use client";

import React, { useState } from "react";
import type { DataFramePreview, LineageLink } from "@/lib/python";

interface DataFrameGridProps {
  dataframe: DataFramePreview;
  lineage?: LineageLink[];
}

const VIRTUALIZE_THRESHOLD = 200;
const ROW_HEIGHT = 32;
const VIEWPORT_HEIGHT = 320;

function formatCell(val: unknown): React.ReactNode {
  if (val === null || val === undefined || (typeof val === "number" && Number.isNaN(val))) {
    return (
      <span className="rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-muted-foreground)]">
        NaN
      </span>
    );
  }
  if (typeof val === "boolean") return val ? "True" : "False";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export function DataFrameGrid({ dataframe, lineage = [] }: DataFrameGridProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const slotByCol = new Map<string, number>();
  for (const link of lineage) {
    if (link.column && !slotByCol.has(link.column)) {
      slotByCol.set(link.column, link.slot);
    }
  }

  const totalRows = dataframe.rows.length;
  const virtualize = totalRows > VIRTUALIZE_THRESHOLD;
  const startIdx = virtualize ? Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 4) : 0;
  const visibleCount = virtualize ? Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + 10 : totalRows;
  const visibleRows = dataframe.rows.slice(startIdx, startIdx + visibleCount);
  const topPad = virtualize ? startIdx * ROW_HEIGHT : 0;
  const bottomPad = virtualize
    ? Math.max(0, (totalRows - (startIdx + visibleRows.length)) * ROW_HEIGHT)
    : 0;

  return (
    <div
      className="overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-card)]"
      style={{ maxHeight: VIEWPORT_HEIGHT }}
      onScroll={(e) => virtualize && setScrollTop(e.currentTarget.scrollTop)}
    >
      <table role="grid" className="w-full border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 bg-[var(--color-header-surface,var(--color-muted))]">
          <tr role="row">
            <th
              role="columnheader"
              className="tabular-cell border-r border-b border-[var(--color-border)] px-2 py-2 text-[11px] font-semibold text-[var(--color-muted-foreground)]"
            >
              #
            </th>
            {dataframe.columns.map((col) => {
              const slot = slotByCol.get(col);
              return (
                <th
                  key={col}
                  role="columnheader"
                  data-result-col={col}
                  className="border-r border-b border-[var(--color-border)] px-2.5 py-2 font-semibold text-[var(--color-foreground)] last:border-r-0"
                  style={
                    slot
                      ? { boxShadow: `inset 0 -2px 0 var(--color-ref-${slot})` }
                      : undefined
                  }
                >
                  <div className="tabular-cell">{col}</div>
                  <div className="text-[10px] font-normal text-[var(--color-muted-foreground)]">
                    {dataframe.dtypes[col] ?? "object"}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {topPad > 0 && (
            <tr>
              <td colSpan={dataframe.columns.length + 1} style={{ height: topPad }} />
            </tr>
          )}
          {visibleRows.map((row, offset) => {
            const idx = startIdx + offset;
            return (
              <tr
                key={idx}
                role="row"
                className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-muted)]/40"
              >
                <td
                  role="gridcell"
                  className="tabular-cell border-r border-[var(--color-border)] px-2 py-1.5 text-[11px] text-[var(--color-muted-foreground)]"
                >
                  {idx}
                </td>
                {dataframe.columns.map((col) => (
                  <td
                    key={col}
                    role="gridcell"
                    className="tabular-cell border-r border-[var(--color-border)] px-2.5 py-1.5 text-[var(--color-foreground)] last:border-r-0"
                  >
                    {formatCell(row[col])}
                  </td>
                ))}
              </tr>
            );
          })}
          {bottomPad > 0 && (
            <tr>
              <td colSpan={dataframe.columns.length + 1} style={{ height: bottomPad }} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
