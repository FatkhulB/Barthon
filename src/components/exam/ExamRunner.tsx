"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Lock, Play, Trophy } from "lucide-react";
import { defaultCatalog } from "@/data";
import { buildExamPlan, computeReadinessReport, type ExamTaskResult } from "@/lib/exam";
import { useProgress } from "@/lib/progress";
import { getBrowserEngine, gradeSubmission } from "@/lib/python";
import { PythonEditor } from "@/components/studio";
import { RichInlineText } from "@/components/ui/RichInlineText";

export function ExamRunner() {
  const { summary, record } = useProgress();
  const missions = useMemo(() => defaultCatalog.listMissions(), []);
  const [seed, setSeed] = useState("exam-2026-default");
  const plan = useMemo(
    () => buildExamPlan({ poolIds: missions.map((m) => m.id), seed, count: 4 }),
    [missions, seed],
  );
  const [idx, setIdx] = useState(0);
  const [code, setCode] = useState("");
  const [cursor, setCursor] = useState(0);
  const [started, setStarted] = useState(false);
  const [results, setResults] = useState<ExamTaskResult[]>([]);
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(false);

  const activeMission = missions.find((m) => m.id === plan.missionIds[idx]);
  const dataset = useMemo(
    () =>
      activeMission
        ? defaultCatalog.dataset(activeMission.datasetId)
        : defaultCatalog.dataset("warung-kas"),
    [activeMission],
  );

  const startExam = () => {
    const first = missions.find((m) => m.id === plan.missionIds[0]);
    setIdx(0);
    setResults([]);
    setDone(false);
    setCode(first?.starterCode ?? "");
    setCursor(first?.starterCode.length ?? 0);
    setStarted(true);
  };

  const handleSubmit = async () => {
    if (!activeMission) return;
    setChecking(true);
    try {
      const engine = await getBrowserEngine();
      const report = await gradeSubmission(activeMission.gradingSpec, code, {
        engine,
        dataset,
        seed: `${seed}-${activeMission.id}`,
        attempt: { hintStage: 0, durationMs: 0, attempts: 1 },
      });
      const updated = [...results, { missionId: activeMission.id, stars: report.stars }];
      setResults(updated);

      if (idx + 1 >= plan.missionIds.length) {
        const readiness = computeReadinessReport(updated);
        record({
          type: "exam_completed",
          session: {
            localExamId: `${seed}-${Date.now()}`,
            seed,
            scorePct: readiness.scorePct,
            starsBreakdown: Object.fromEntries(updated.map((r) => [r.missionId, r.stars])),
            radarSnapshot: { ...summary.radar },
            completedAt: new Date().toISOString(),
          },
        });
        setDone(true);
      } else {
        const nextMission = missions.find((m) => m.id === plan.missionIds[idx + 1]);
        setIdx(idx + 1);
        setCode(nextMission?.starterCode ?? "");
        setCursor(nextMission?.starterCode.length ?? 0);
      }
    } finally {
      setChecking(false);
    }
  };

  if (!started) {
    return (
      <div className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-warning)]">
          <Lock className="h-4 w-4" aria-hidden="true" />
          Sensei Hint Dinonaktifkan Selama Ujian
        </div>
        <h2 className="text-lg font-bold">Simulasi Ujian Python (4 Misi Acak Deterministik)</h2>
        <div>
          <label htmlFor="examSeed" className="block text-xs font-semibold text-[var(--color-muted-foreground)]">
            Seed Ujian
          </label>
          <input
            id="examSeed"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            className="tabular-cell mt-1 rounded-lg border border-[var(--color-input-border)] bg-[var(--color-sheet-surface)] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={startExam}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-[var(--color-on-primary)]"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          Mulai Mock Exam
        </button>
      </div>
    );
  }

  if (done) {
    const readiness = computeReadinessReport(results);
    return (
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center">
        <Trophy className="mx-auto h-10 w-10 text-[var(--color-accent)]" aria-hidden="true" />
        <h2 className="mt-3 text-2xl font-bold">Laporan Kesiapan Mock Exam</h2>
        <div className="tabular-cell mt-2 text-3xl font-bold text-[var(--color-primary)]">
          {readiness.scorePct}%
        </div>
        <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
          Status:{" "}
          <strong className="uppercase text-[var(--color-foreground)]">
            {readiness.band === "ready"
              ? "Siap Kerja"
              : readiness.band === "almost"
                ? "Hampir Siap"
                : "Perlu Ulasan"}
          </strong>{" "}
          · Lulus {readiness.passedTasks}/{readiness.totalTasks} misi ({readiness.totalStars}/
          {readiness.maxStars} bintang)
        </p>
        <button
          type="button"
          onClick={() => setStarted(false)}
          className="mt-6 rounded-xl bg-[var(--color-primary)] px-5 py-2 text-xs font-bold text-[var(--color-on-primary)]"
        >
          Uji Seed Lain
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-[var(--color-warning)]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Sensei terkunci · Soal {idx + 1} / {plan.missionIds.length}
        </span>
        <span className="tabular-cell text-[var(--color-muted-foreground)]">
          {activeMission?.moduleCode}
        </span>
      </div>

      {activeMission && (
        <div className="space-y-1">
          <h2 className="text-lg font-bold">
            {defaultCatalog.copy(activeMission.titleId, activeMission.copyParams)}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--color-muted-foreground)]">
            <RichInlineText
              text={defaultCatalog.copy(activeMission.briefId, activeMission.copyParams)}
            />
          </p>
        </div>
      )}

      <PythonEditor
        code={code}
        cursor={cursor}
        dataset={dataset}
        onChange={(next, pos) => {
          setCode(next);
          setCursor(pos);
        }}
        onCursorChange={setCursor}
        onRun={handleSubmit}
        onFormat={() => undefined}
        onToggleXRay={() => undefined}
        onCycleF4={() => undefined}
        onUndo={() => undefined}
        onRedo={() => undefined}
      />

      <div className="flex justify-end">
        <button
          type="button"
          disabled={checking}
          onClick={handleSubmit}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-2 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
        >
          {checking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Kirim Jawaban & Lanjut
        </button>
      </div>
    </div>
  );
}
