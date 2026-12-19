"use client";

import React from "react";
import { Database, Table2, Variable } from "lucide-react";
import type { DatasetSpec, LineageLink } from "@/lib/python";

interface DatasetExplorerProps {
  dataset: DatasetSpec;
  lineage?: LineageLink[];
  onInsertToken?: (token: string) => void;
}

export function DatasetExplorer({
  dataset,
  lineage = [],
  onInsertToken,
}: DatasetExplorerProps) {
  const slotBySource = new Map<string, number>();
  for (const link of lineage) {
    if (!slotBySource.has(link.fromSource)) {
      slotBySource.set(link.fromSource, link.slot);
    }
    if (link.column && !slotBySource.has(`${link.fromSource}.${link.column}`)) {
      slotBySource.set(`${link.fromSource}.${link.column}`, link.slot);
    }
  }

  return (
    <aside
      aria-label="Penjelajah Dataset"
      className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3"
    >
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-2">
        <Database className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
        <div className="min-w-0">
          <h3 className="truncate text-xs font-bold text-[var(--color-foreground)]">
            {dataset.title}
          </h3>
          <p className="text-[11px] text-[var(--color-muted-foreground)]">
            Klik nama variabel/kolom untuk menyisipkan
          </p>
        </div>
      </div>

      {dataset.variables.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-muted-foreground)] uppercase">
            <Variable className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Variabel Global</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {dataset.variables.map((v) => {
              const slot = slotBySource.get(v.name);
              return (
                <button
                  key={v.name}
                  type="button"
                  data-schema-source={v.name}
                  onClick={() => onInsertToken?.(v.name)}
                  className="tabular-cell inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-2 py-1 text-xs font-medium text-[var(--color-foreground)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  style={slot ? { borderColor: `var(--color-ref-${slot})` } : undefined}
                >
                  <span>{v.name}</span>
                  <span className="text-[10px] text-[var(--color-muted-foreground)]">
                    {v.type}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {dataset.tables.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-muted-foreground)] uppercase">
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>DataFrame ({dataset.tables.length})</span>
          </div>
          {dataset.tables.map((table) => (
            <div
              key={table.name}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-2"
            >
              <button
                type="button"
                data-schema-source={table.name}
                onClick={() => onInsertToken?.(table.name)}
                className="tabular-cell mb-1.5 flex w-full items-center justify-between text-left text-xs font-bold text-[var(--color-primary)] hover:underline"
              >
                <span>{table.name}</span>
                {typeof table.rowCount === "number" && (
                  <span className="text-[10px] font-normal text-[var(--color-muted-foreground)]">
                    {table.rowCount} baris
                  </span>
                )}
              </button>
              <ul className="space-y-1">
                {table.columns.map((col) => {
                  const key = `${table.name}.${col.name}`;
                  const slot = slotBySource.get(key);
                  return (
                    <li key={col.name}>
                      <button
                        type="button"
                        data-schema-col={key}
                        onClick={() => onInsertToken?.(`"${col.name}"`)}
                        className="flex w-full items-center justify-between rounded px-1.5 py-0.5 text-left text-[11px] transition-colors hover:bg-[var(--color-muted)]"
                        style={
                          slot
                            ? { boxShadow: `inset 2px 0 0 var(--color-ref-${slot})` }
                            : undefined
                        }
                      >
                        <span className="tabular-cell font-medium text-[var(--color-foreground)]">
                          {col.name}
                        </span>
                        <span className="tabular-cell text-[10px] text-[var(--color-muted-foreground)]">
                          {col.dtype}
                          {col.nullable ? "?" : ""}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
