"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Loader2, Play } from "lucide-react";
import { defaultCatalog } from "@/data";
import { formatChapterBadge } from "@/lib/learning/chapter-labels";
import { useProgress } from "@/lib/progress";
import { getBrowserEngine, gradeSubmission } from "@/lib/python";
import { PythonEditor } from "@/components/studio";
import { RichInlineText } from "@/components/ui/RichInlineText";

export default function PlacementPage() {
  const { record } = useProgress();
  const questions = useMemo(() => defaultCatalog.placementQuestions(), []);
  const [index, setIndex] = useState(0);
  const [code, setCode] = useState(questions[0]?.starterCode ?? "");
  const [cursor, setCursor] = useState(code.length);
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<Array<{ id: string; tier: number; stars: number }>>([]);
  const [done, setDone] = useState(false);

  const current = questions[index];
  const dataset = useMemo(
    () => (current ? defaultCatalog.dataset(current.datasetId) : defaultCatalog.dataset("warung-kas")),
    [current],
  );

  const handleSubmit = async () => {
    if (!current) return;
    setChecking(true);
    try {
      const engine = await getBrowserEngine();
      const report = await gradeSubmission(current.gradingSpec, code, {
        engine,
        dataset,
        seed: `placement-${current.id}`,
        attempt: { hintStage: 0, durationMs: 0, attempts: 1 },
      });
      const updated = [...results, { id: current.id, tier: current.tier, stars: report.stars }];
      setResults(updated);
      if (index + 1 >= questions.length) {
        const passed = updated.filter((r) => r.stars >= 2);
        const recommendedTier = passed.length
          ? (Math.min(5, Math.max(...passed.map((r) => r.tier))) as 0 | 1 | 2 | 3 | 4 | 5)
          : 0;
        record({
          type: "placement_completed",
          bonusScores: { corePython: Math.min(40, passed.length * 6) },
          selectedTier: recommendedTier,
        });
        setDone(true);
      } else {
        const nextQ = questions[index + 1];
        setIndex(index + 1);
        setCode(nextQ.starterCode);
        setCursor(nextQ.starterCode.length);
      }
    } finally {
      setChecking(false);
    }
  };

  if (done || !current) {
    const passed = results.filter((r) => r.stars >= 2);
    const tier = passed.length ? Math.min(5, Math.max(...passed.map((r) => r.tier))) : 0;
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--color-success)]" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-bold">Tes Penempatan Selesai!</h1>
          <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
            Anda lulus <strong className="tabular-cell">{passed.length} / {questions.length}</strong> soal adaptif.
            Rekomendasi titik mulai:{" "}
            <strong className="text-[var(--color-primary)]">{formatChapterBadge(tier)}</strong>.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href={`/tracks#bab-${tier + 1}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-bold text-[var(--color-on-primary)]"
            >
              Mulai dari {formatChapterBadge(tier)}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Tes Penempatan Adaptif · {formatChapterBadge(current.tier)}
          </span>
          <h1 className="mt-1 text-xl font-bold">
            Soal {index + 1} dari {questions.length}
          </h1>
        </div>
        <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-3 py-1 text-xs font-semibold">
          {Math.round(((index) / questions.length) * 100)}%
        </span>
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 text-sm">
        <RichInlineText text={defaultCatalog.copy(current.promptId)} />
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
        onRun={handleSubmit}
        onFormat={() => undefined}
        onToggleXRay={() => undefined}
        onCycleF4={() => undefined}
        onUndo={() => undefined}
        onRedo={() => undefined}
      />

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (index + 1 >= questions.length) {
              setDone(true);
            } else {
              const nextQ = questions[index + 1];
              setResults((r) => [...r, { id: current.id, tier: current.tier, stars: 0 }]);
              setIndex(index + 1);
              setCode(nextQ.starterCode);
              setCursor(nextQ.starterCode.length);
            }
          }}
          className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-xs font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
        >
          Lewati
        </button>
        <button
          type="button"
          disabled={checking}
          onClick={handleSubmit}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-2 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
        >
          {checking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Kirim & Lanjut
        </button>
      </div>
    </main>
  );
}
