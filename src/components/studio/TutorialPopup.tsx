"use client";

import React from "react";
import { AlertTriangle, Briefcase, CheckCircle2, Sparkles } from "lucide-react";
import type { MissionStepSpec } from "@/lib/catalog";
import { BariMascot } from "@/components/mascot/BariMascot";
import { RichInlineText } from "@/components/ui/RichInlineText";

interface TutorialPopupProps {
  step: MissionStepSpec;
  completed: boolean;
  totalSteps: number;
  resolveCopy: (id: string, params?: Record<string, string | number | boolean>) => string;
  copyParams?: Record<string, string | number>;
  onInsertExample?: (code: string) => void;
}

export function TutorialPopup({
  step,
  completed,
  totalSteps,
  resolveCopy,
  copyParams,
  onInsertExample,
}: TutorialPopupProps) {
  return (
    <div className="rounded-xl border border-[var(--color-primary)]/35 bg-[var(--color-card)] p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <BariMascot mood={completed ? "cheering" : "thinking"} size="sm" className="shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/12 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-primary)]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Langkah {step.stepNumber} / {totalSteps}
            </span>
            {completed && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-success)]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Tercapai
              </span>
            )}
          </div>

          <h4 className="text-sm font-bold text-[var(--color-foreground)]">
            <RichInlineText text={resolveCopy(step.actionHeadlineId, copyParams)} />
          </h4>
          <p className="text-xs leading-relaxed text-[var(--color-muted-foreground)]">
            <RichInlineText text={resolveCopy(step.whyOperationId, copyParams)} />
          </p>

          {step.logicDisplay && (
            <div className="tabular-cell rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/60 px-3 py-1.5 text-xs font-medium text-[var(--color-primary)]">
              {step.logicDisplay}
            </div>
          )}

          {step.tokenExplanations.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {step.tokenExplanations.slice(0, 5).map((tok, idx) => (
                <div
                  key={`${tok.token}-${idx}`}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-2 py-1 text-[11px]"
                >
                  <code className="tabular-cell font-bold text-[var(--color-primary)]">
                    {tok.token}
                  </code>
                  <span className="ml-1 text-[var(--color-muted-foreground)]">
                    — {resolveCopy(tok.roleId, copyParams)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-2 pt-1 sm:grid-cols-2">
            <div className="flex items-start gap-1.5 rounded-lg border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/8 p-2 text-[11px]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
              <span>
                <RichInlineText text={resolveCopy(step.pitfallWarningId, copyParams)} />
              </span>
            </div>
            <div className="flex items-start gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-2 text-[11px]">
              <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              <span>
                <RichInlineText text={resolveCopy(step.realWorldUseCaseId, copyParams)} />
              </span>
            </div>
          </div>

          {onInsertExample && step.expectedCode && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[var(--color-muted-foreground)]">
                <RichInlineText text={resolveCopy(step.workedExampleId, copyParams)} />
              </span>
              <button
                type="button"
                onClick={() => onInsertExample(step.expectedCode)}
                className="shrink-0 rounded-md border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)]"
              >
                Sisipkan contoh
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
