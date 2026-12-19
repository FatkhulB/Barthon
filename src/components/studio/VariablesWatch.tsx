"use client";

import React from "react";
import type { VariableSummary } from "@/lib/python";

interface VariablesWatchProps {
  variables: VariableSummary[];
  changedKeys?: string[];
}

export function VariablesWatch({ variables, changedKeys = [] }: VariablesWatchProps) {
  if (variables.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-[var(--color-border)] p-3 text-xs text-[var(--color-muted-foreground)]">
        Belum ada variabel lokal yang terikat.
      </p>
    );
  }

  const changed = new Set(changedKeys);
  return (
    <div className="overflow-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-card)]">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="bg-[var(--color-header-surface,var(--color-muted))] text-[11px] text-[var(--color-muted-foreground)]">
          <tr>
            <th className="border-b border-[var(--color-border)] px-2.5 py-1.5 font-semibold">
              Variabel
            </th>
            <th className="border-b border-[var(--color-border)] px-2.5 py-1.5 font-semibold">
              Tipe
            </th>
            <th className="border-b border-[var(--color-border)] px-2.5 py-1.5 font-semibold">
              Nilai
            </th>
            <th className="border-b border-[var(--color-border)] px-2.5 py-1.5 font-semibold">
              id()
            </th>
          </tr>
        </thead>
        <tbody>
          {variables.map((v) => (
            <tr
              key={v.name}
              className={
                changed.has(v.name)
                  ? "border-b border-[var(--color-border)] bg-[var(--color-accent)]/12 last:border-b-0"
                  : "border-b border-[var(--color-border)] last:border-b-0"
              }
            >
              <td className="tabular-cell px-2.5 py-1.5 font-semibold text-[var(--color-primary)]">
                {v.name}
              </td>
              <td className="tabular-cell px-2.5 py-1.5 text-[var(--color-muted-foreground)]">
                {v.typeName}
              </td>
              <td className="tabular-cell max-w-[260px] truncate px-2.5 py-1.5 text-[var(--color-foreground)]">
                {v.repr}
              </td>
              <td className="tabular-cell px-2.5 py-1.5 text-[11px] text-[var(--color-muted-foreground)]">
                {v.id}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
