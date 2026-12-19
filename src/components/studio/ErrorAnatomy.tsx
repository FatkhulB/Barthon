"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { Diagnostic, GradeReport } from "@/lib/python";
import { cn } from "@/lib/utils";
import { RichInlineText } from "@/components/ui/RichInlineText";

interface ErrorAnatomyProps {
  diagnostics: Diagnostic[];
  report?: GradeReport;
  resolveCopy: (code: string, params?: Record<string, string | number | boolean>) => string;
}

const DIM_LABELS: Record<"D1" | "D2" | "D3" | "D4" | "D5", string> = {
  D1: "Kebenaran",
  D2: "Struktur AST",
  D3: "Invariansi",
  D4: "Kebersihan PEP-8",
  D5: "Efisiensi",
};

export function ErrorAnatomy({ diagnostics, report, resolveCopy }: ErrorAnatomyProps) {
  if (!report && diagnostics.length === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5">
      {report && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["D1", "D2", "D3", "D4", "D5"] as const).map((dim) => {
              const passed = report.dims[dim].passed;
              return (
                <span
                  key={dim}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                    passed
                      ? "border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-[var(--color-success)]"
                      : "border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/10 text-[var(--color-destructive)]",
                  )}
                >
                  {passed ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    {dim} {DIM_LABELS[dim]}
                  </span>
                </span>
              );
            })}
          </div>
          <span className="tabular-cell text-xs font-semibold text-[var(--color-muted-foreground)]">
            Efisiensi: {Math.round(report.efficiencyScore)}/100
          </span>
        </div>
      )}

      {diagnostics.length > 0 && (
        <ul className="space-y-2" aria-label="Anatomi diagnostik kode">
          {diagnostics.map((d, idx) => {
            const Icon =
              d.severity === "error"
                ? ShieldAlert
                : d.severity === "warn"
                  ? AlertTriangle
                  : Info;
            return (
              <li
                key={`${d.code}-${idx}`}
                className={cn(
                  "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs",
                  d.severity === "error"
                    ? "border-[var(--color-destructive)]/40 bg-[var(--color-destructive)]/8 text-[var(--color-foreground)]"
                    : d.severity === "warn"
                      ? "border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-[var(--color-foreground)]"
                      : "border-[var(--color-primary)]/30 bg-[var(--color-primary)]/8 text-[var(--color-foreground)]",
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0",
                    d.severity === "error"
                      ? "text-[var(--color-destructive)]"
                      : d.severity === "warn"
                        ? "text-[var(--color-warning)]"
                        : "text-[var(--color-primary)]",
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="tabular-cell text-[10px] font-bold tracking-wide text-[var(--color-muted-foreground)] uppercase">
                    {d.code}
                  </div>
                  <p className="leading-relaxed">
                    <RichInlineText text={resolveCopy(d.code, d.params)} />
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
