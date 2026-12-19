"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Table, Terminal, Variable } from "lucide-react";
import type { LineageLink, RunResult } from "@/lib/python";
import { cn } from "@/lib/utils";
import { DataFrameGrid } from "./DataFrameGrid";
import { VariablesWatch } from "./VariablesWatch";

interface OutputInspectorProps {
  result?: RunResult;
  lineage?: LineageLink[];
}

type InspectorTab = "output" | "dataframe" | "locals";

export function OutputInspector({ result, lineage = [] }: OutputInspectorProps) {
  const [tab, setTab] = useState<InspectorTab>("output");

  if (!result) {
    return (
      <div className="flex min-h-[150px] items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-5 text-center text-sm text-[var(--color-muted-foreground)]">
        <span>
          Tekan{" "}
          <kbd className="mx-1 rounded border border-[var(--color-border)] bg-[var(--color-muted)] px-1.5 py-0.5 text-xs font-semibold">
            Ctrl/Cmd + Enter
          </kbd>{" "}
          atau klik <strong>Jalankan</strong> untuk mengeksekusi di CPython WASM.
        </span>
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="rounded-xl border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/5 p-4 text-sm text-[var(--color-destructive)]">
        <div className="flex items-center gap-2 font-semibold">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {result.error.type} ({result.error.code})
            {result.error.lineno ? ` — baris ${result.error.lineno}` : ""}
          </span>
        </div>
        <p className="tabular-cell mt-1 text-xs">{result.error.message}</p>
      </div>
    );
  }

  const effectiveTab: InspectorTab =
    tab === "dataframe" && !result.dataframe ? "output" : tab;

  const tabs: Array<{ id: InspectorTab; label: string; icon: React.ReactNode }> = [
    { id: "output", label: "Keluaran", icon: <Terminal className="h-3.5 w-3.5" aria-hidden="true" /> },
    ...(result.dataframe
      ? [
          {
            id: "dataframe" as const,
            label: `DataFrame (${result.dataframe.totalRows})`,
            icon: <Table className="h-3.5 w-3.5" aria-hidden="true" />,
          },
        ]
      : []),
    {
      id: "locals",
      label: `Variabel (${result.locals.length})`,
      icon: <Variable className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-sheet-surface)]">
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-header-surface)] px-3 py-2 text-xs"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" aria-hidden="true" />
          <div className="flex items-center gap-1" role="tablist" aria-label="Inspektor hasil Python">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={effectiveTab === item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                  effectiveTab === item.id
                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]",
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="tabular-cell flex items-center gap-2 text-[var(--color-muted-foreground)]">
          <span>{result.opCount} ops</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {result.durationMs} ms
          </span>
        </div>
      </div>

      <div className="p-3">
        {effectiveTab === "dataframe" && result.dataframe ? (
          <DataFrameGrid dataframe={result.dataframe} lineage={lineage} />
        ) : effectiveTab === "locals" ? (
          <VariablesWatch variables={result.locals} />
        ) : (
          <div className="space-y-3">
            {result.dataframe && (
              <DataFrameGrid dataframe={result.dataframe} lineage={lineage} />
            )}
            {result.stdout && (
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2.5">
                <div className="mb-1 text-[10px] font-semibold tracking-wide text-[var(--color-muted-foreground)] uppercase">
                  stdout
                </div>
                <pre className="tabular-cell m-0 overflow-x-auto whitespace-pre-wrap text-xs text-[var(--color-foreground)]">
                  {result.stdout}
                </pre>
              </div>
            )}
            {result.stderr && (
              <div className="rounded-lg border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-2.5">
                <div className="mb-1 text-[10px] font-semibold tracking-wide text-[var(--color-warning)] uppercase">
                  stderr
                </div>
                <pre className="tabular-cell m-0 overflow-x-auto whitespace-pre-wrap text-xs text-[var(--color-foreground)]">
                  {result.stderr}
                </pre>
              </div>
            )}
            {result.valueJson !== null && (
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2.5">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold tracking-wide text-[var(--color-muted-foreground)] uppercase">
                  <span>Nilai Akhir</span>
                  <span className="tabular-cell normal-case">{result.valueType}</span>
                </div>
                <pre className="tabular-cell m-0 overflow-x-auto whitespace-pre-wrap text-xs text-[var(--color-foreground)]">
                  {result.valueJson}
                </pre>
              </div>
            )}
            {!result.stdout && !result.stderr && result.valueJson === null && !result.dataframe && (
              <p className="text-xs text-[var(--color-muted-foreground)]">
                Skrip selesai dieksekusi tanpa keluaran stdout. Periksa tab <strong>Variabel</strong> untuk melihat nilai di memori.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
