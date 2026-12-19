"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Play, Stethoscope } from "lucide-react";
import { defaultCatalog } from "@/data";
import type { ClinicCase } from "@/lib/catalog";
import { useProgress } from "@/lib/progress";
import { getBrowserEngine, gradeSubmission, type GradeReport } from "@/lib/python";
import { ErrorAnatomy, PythonEditor } from "@/components/studio";
import { RichInlineText } from "@/components/ui/RichInlineText";
import { cn } from "@/lib/utils";

export function ClinicInspector({ clinicCase }: { clinicCase: ClinicCase }) {
  const { record } = useProgress();
  const dataset = useMemo(() => defaultCatalog.dataset(clinicCase.datasetId), [clinicCase.datasetId]);
  const [code, setCode] = useState(clinicCase.brokenCode);
  const [cursor, setCursor] = useState(code.length);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [report, setReport] = useState<GradeReport | null>(null);

  const quizCorrect = selectedOpt === clinicCase.rootCauseQuestion.correctIndex;
  const resolveCopy = (id: string, params?: Record<string, string | number | boolean>) =>
    defaultCatalog.hasCopy(id) ? defaultCatalog.copy(id, params) : id;

  const handleCheck = async () => {
    setChecking(true);
    try {
      const engine = await getBrowserEngine();
      const nextReport = await gradeSubmission(clinicCase.gradingSpec, code, {
        engine,
        dataset,
        seed: `clinic-${clinicCase.slug}`,
        attempt: { hintStage: 0, durationMs: 0, attempts: 1 },
      });
      setReport(nextReport);
      if (nextReport.stars >= 2) {
        record({ type: "clinic_bug_fixed", bugSlug: clinicCase.slug });
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <Link
          href="/clinic"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Semua Kasus Clinic
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-destructive)]/12 px-2.5 py-0.5 font-bold text-[var(--color-destructive)]">
            <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
            {clinicCase.category}
          </span>
          <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 font-semibold">
            Tier {clinicCase.tier}
          </span>
        </div>
        <h1 className="mt-2 text-xl font-bold">{resolveCopy(clinicCase.titleId)}</h1>
        <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
          <RichInlineText text={resolveCopy(clinicCase.symptomId)} />
        </p>
      </div>

      <section className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 text-xs">
        <h2 className="text-sm font-bold">1. Diagnosa Akar Masalah</h2>
        <p className="text-[var(--color-muted-foreground)]">
          <RichInlineText text={resolveCopy(clinicCase.rootCauseQuestion.promptId)} />
        </p>
        <div className="grid gap-2">
          {clinicCase.rootCauseQuestion.optionsIds.map((optId, idx) => (
            <button
              key={optId}
              type="button"
              onClick={() => setSelectedOpt(idx)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left font-medium transition-colors",
                selectedOpt === idx
                  ? idx === clinicCase.rootCauseQuestion.correctIndex
                    ? "border-[var(--color-success)] bg-[var(--color-success)]/12 text-[var(--color-success)]"
                    : "border-[var(--color-destructive)] bg-[var(--color-destructive)]/12 text-[var(--color-destructive)]"
                  : "border-[var(--color-border)] bg-[var(--color-sheet-surface)] hover:border-[var(--color-primary)]",
              )}
            >
              {resolveCopy(optId)}
            </button>
          ))}
        </div>
        {selectedOpt !== null && (
          <p className="rounded-lg bg-[var(--color-muted)]/60 p-2.5 leading-relaxed">
            <strong>{quizCorrect ? "Tepat!" : "Kurang tepat."} </strong>
            <RichInlineText text={resolveCopy(clinicCase.rootCauseQuestion.explanationId)} />
          </p>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">2. Perbaiki Kode di CPython Sandbox</h2>
          <button
            type="button"
            disabled={checking}
            onClick={handleCheck}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
          >
            {checking ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Uji Perbaikan
          </button>
        </div>

        <PythonEditor
          code={code}
          cursor={cursor}
          dataset={dataset}
          onChange={(next, pos) => {
            setCode(next);
            setCursor(pos);
          }}
          onCursorChange={setCursor}
          onRun={handleCheck}
          onFormat={() => undefined}
          onToggleXRay={() => undefined}
          onCycleF4={() => undefined}
          onUndo={() => undefined}
          onRedo={() => undefined}
        />

        {report && (
          <div className="space-y-2">
            {report.stars >= 2 && (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-3 py-2 text-xs font-bold text-[var(--color-success)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Kasus berhasil disembuhkan (★{report.stars})! XP tercatat.
              </div>
            )}
            <ErrorAnatomy diagnostics={report.diagnostics} report={report} resolveCopy={resolveCopy} />
          </div>
        )}
      </section>
    </div>
  );
}
