"use client";

import React from "react";
import { CheckCircle2, Circle } from "lucide-react";
import type { TutorialPlanState } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { RichInlineText } from "@/components/ui/RichInlineText";

interface StepChecklistProps {
  plan: TutorialPlanState;
  resolveCopy: (id: string, params?: Record<string, string | number | boolean>) => string;
  copyParams?: Record<string, string | number>;
}

export function StepChecklist({ plan, resolveCopy, copyParams }: StepChecklistProps) {
  if (plan.totalSteps === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-bold text-[var(--color-foreground)]">Daftar Langkah</span>
        <span className="tabular-cell text-[11px] font-semibold text-[var(--color-primary)]">
          {plan.completedCount}/{plan.totalSteps}
        </span>
      </div>
      <ol className="space-y-1.5">
        {plan.steps.map((item, idx) => {
          const isActive = idx === plan.activeStepIndex && !item.completed;
          return (
            <li
              key={item.spec.id}
              className={cn(
                "flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs",
                isActive
                  ? "bg-[var(--color-primary)]/10 text-[var(--color-foreground)]"
                  : item.completed
                    ? "text-[var(--color-success)]"
                    : "text-[var(--color-muted-foreground)]",
              )}
            >
              {item.completed ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="leading-snug">
                <RichInlineText text={resolveCopy(item.spec.actionHeadlineId, copyParams)} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
