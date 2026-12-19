"use client";

import React, { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Code2, Sigma } from "lucide-react";
import type { DeepLessonSpec } from "@/lib/catalog";
import { RichInlineText } from "@/components/ui/RichInlineText";

interface DeepConceptPanelProps {
  lesson: DeepLessonSpec;
  resolveCopy: (id: string, params?: Record<string, string | number | boolean>) => string;
  copyParams?: Record<string, string | number>;
}

export function DeepConceptPanel({
  lesson,
  resolveCopy,
  copyParams,
}: DeepConceptPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold text-[var(--color-foreground)] hover:bg-[var(--color-muted)]/40"
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          Materi Konsep Mendalam
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[var(--color-muted-foreground)]" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="space-y-4 border-t border-[var(--color-border)] p-4 text-xs">
          <p className="leading-relaxed text-[var(--color-foreground)]">
            <RichInlineText text={resolveCopy(lesson.conceptOverviewId, copyParams)} />
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-bold text-[var(--color-primary)]">
                <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{resolveCopy(lesson.mathSection.titleId, copyParams)}</span>
              </div>
              <div className="tabular-cell rounded bg-[var(--color-muted)] px-2.5 py-1.5 font-semibold">
                {lesson.mathSection.equationDisplay}
              </div>
              <p className="mt-2 text-[var(--color-muted-foreground)]">
                <RichInlineText text={resolveCopy(lesson.mathSection.workedExampleId, copyParams)} />
              </p>
            </div>

            <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-bold text-[var(--color-accent)]">
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pemetaan Sintaks Python</span>
              </div>
              <pre className="tabular-cell m-0 overflow-x-auto rounded bg-[var(--color-muted)] px-2.5 py-1.5 text-[11px]">
                {lesson.pythonMapping.patternCode}
              </pre>
              {lesson.pythonMapping.syntaxBreakdown.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {lesson.pythonMapping.syntaxBreakdown.map((item, idx) => (
                    <li key={idx} className="text-[11px]">
                      <code className="tabular-cell font-bold text-[var(--color-primary)]">
                        {item.syntax}
                      </code>
                      <span className="ml-1 text-[var(--color-muted-foreground)]">
                        — {resolveCopy(item.roleId, copyParams)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-[var(--color-destructive)]/35 bg-[var(--color-destructive)]/6 p-3">
              <div className="mb-1 font-bold text-[var(--color-destructive)]">
                {resolveCopy(lesson.whyUseThis.comparison.badWayLabelId, copyParams)}
              </div>
              <pre className="tabular-cell m-0 overflow-x-auto text-[11px]">
                {lesson.whyUseThis.comparison.badWayExample}
              </pre>
            </div>
            <div className="rounded-lg border border-[var(--color-success)]/35 bg-[var(--color-success)]/6 p-3">
              <div className="mb-1 font-bold text-[var(--color-success)]">
                {resolveCopy(lesson.whyUseThis.comparison.goodWayLabelId, copyParams)}
              </div>
              <pre className="tabular-cell m-0 overflow-x-auto text-[11px]">
                {lesson.whyUseThis.comparison.goodWayExample}
              </pre>
            </div>
          </div>

          <p className="text-[var(--color-muted-foreground)]">
            <strong className="text-[var(--color-foreground)]">Jebakan umum: </strong>
            <RichInlineText text={resolveCopy(lesson.whyUseThis.commonPitfallId, copyParams)} />
          </p>
        </div>
      )}
    </section>
  );
}
