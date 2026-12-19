"use client";

import React from "react";
import { AlertTriangle, Layers } from "lucide-react";
import type { HeapLabResult } from "@/lib/python";

export function EngineHeapPanel({ result }: { result: HeapLabResult }) {
  if (!result.ok) {
    return (
      <p className="rounded-lg border border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/8 p-3 text-xs text-[var(--color-destructive)]">
        {result.error.type}: {result.error.message}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {result.aliases.length > 0 && (
        <div className="rounded-xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/8 p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[var(--color-warning)]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>
              Terdeteksi {result.aliases.length} grup aliasing
              {result.hasDirectAlias ? " (langsung)" : ""}
              {result.hasNestedAlias ? " (bersarang)" : ""}
            </span>
          </div>
          <ul className="mt-2 space-y-1">
            {result.aliases.map((a) => (
              <li key={a.objectId} className="tabular-cell text-[11px]">
                {a.paths.join(" ≡ ")} → {a.typeName} (id: {a.objectId})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {result.objects.slice(0, 12).map((obj) => (
          <div
            key={obj.id}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-bold text-[var(--color-primary)]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                {obj.typeName}
              </span>
              <span className="tabular-cell rounded bg-[var(--color-muted)] px-1.5 py-0.5 text-[10px]">
                {obj.mutable ? "Mutable" : "Immutable"}
              </span>
            </div>
            <div className="tabular-cell mt-1 text-[10px] text-[var(--color-muted-foreground)]">
              id(): {obj.id}
            </div>
            <pre className="tabular-cell mt-1.5 m-0 truncate rounded bg-[var(--color-sheet-surface)] p-2 text-[11px]">
              {obj.repr}
            </pre>
            {obj.aliasedBy.length > 0 && (
              <div className="tabular-cell mt-1.5 text-[10px] font-semibold text-[var(--color-accent)]">
                Direferensikan oleh: {obj.aliasedBy.join(", ")}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
