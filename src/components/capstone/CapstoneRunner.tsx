"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Loader2, Play } from "lucide-react";
import { defaultCatalog } from "@/data";
import type { CapstoneSpec } from "@/lib/catalog";
import { useProgress } from "@/lib/progress";
import { getBrowserEngine, gradeSubmission, type GradeReport } from "@/lib/python";
import { ErrorAnatomy, PythonEditor } from "@/components/studio";
import { RichInlineText } from "@/components/ui/RichInlineText";
import { cn } from "@/lib/utils";
import { CapstoneHeaderBar } from "./CapstoneHeaderBar";
import { useCapstoneBundle } from "./useCapstoneBundle";

export function CapstoneRunner({ capstone }: { capstone: CapstoneSpec }) {
  const { record } = useProgress();
  const title = defaultCatalog.copy(capstone.titleId);
  const subtitle = defaultCatalog.copy(capstone.subtitleId);
  const dataset = useMemo(() => defaultCatalog.dataset(capstone.datasetId), [capstone.datasetId]);
  const bundle = useCapstoneBundle(capstone, title);

  const [activeIdx, setActiveIdx] = useState(0);
  const [codes, setCodes] = useState<Record<string, string>>(() =>
    Object.fromEntries(capstone.tasks.map((t) => [t.id, t.starterCode])),
  );
  const [reports, setReports] = useState<Record<string, GradeReport>>({});
  const [cursor, setCursor] = useState(0);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const task = capstone.tasks[activeIdx];
  const currentCode = task ? (codes[task.id] ?? task.starterCode) : "";
  const completedCount = capstone.tasks.filter((t) => (reports[t.id]?.stars ?? 0) >= 2).length;
  const resolveCopy = (id: string, params?: Record<string, string | number | boolean>) =>
    defaultCatalog.hasCopy(id) ? defaultCatalog.copy(id, params) : id;

  const handleCheck = async () => {
    if (!task) return;
    setChecking(true);
    try {
      const engine = await getBrowserEngine();
      const report = await gradeSubmission(task.gradingSpec, currentCode, {
        engine,
        dataset,
        seed: `cap-${capstone.slug}-${task.id}`,
        attempt: { hintStage: 0, durationMs: 0, attempts: 1 },
      });
      setReports((prev) => ({ ...prev, [task.id]: report }));
      if (report.stars >= 2) {
        record({ type: "capstone_completed", capstoneSlug: capstone.slug, taskId: task.id });
      }
    } finally {
      setChecking(false);
    }
  };

  const handleImport = async (file: File) => {
    setNotice(null);
    const res = await bundle.importFile(file);
    if (!res.ok) {
      setNotice(`Gagal impor (${res.code}): ${res.message}`);
      return;
    }
    const nextCodes = { ...codes };
    res.project.cells
      .filter((c) => c.kind === "code")
      .forEach((cell, i) => {
        const target = capstone.tasks[i];
        if (target) nextCodes[target.id] = cell.source;
      });
    setCodes(nextCodes);
    setNotice(`Berhasil mengimpor ${res.project.cells.length} sel dari ${file.name}.`);
  };

  return (
    <div className="space-y-5">
      <CapstoneHeaderBar
        title={title}
        subtitle={subtitle}
        completedCount={completedCount}
        totalTasks={capstone.tasks.length}
        onExportPy={() => bundle.exportPy(codes)}
        onExportIpynb={() => bundle.exportIpynb(codes)}
        onImportFile={(file) => void handleImport(file)}
      />

      {notice && (
        <p role="status" className="rounded-lg border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-3 py-2 text-xs font-medium">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {capstone.tasks.map((t, idx) => {
          const passed = (reports[t.id]?.stars ?? 0) >= 2;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold",
                idx === activeIdx
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]",
              )}
            >
              {passed && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>Tugas {idx + 1}</span>
            </button>
          );
        })}
      </div>

      {task && (
        <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">{resolveCopy(task.titleId)}</h2>
              <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                <RichInlineText text={resolveCopy(task.briefId)} />
              </p>
            </div>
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
              Uji Tugas
            </button>
          </div>

          <PythonEditor
            code={currentCode}
            cursor={cursor}
            dataset={dataset}
            onChange={(next, pos) => {
              setCodes((prev) => ({ ...prev, [task.id]: next }));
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

          {reports[task.id] && (
            <ErrorAnatomy
              diagnostics={reports[task.id].diagnostics}
              report={reports[task.id]}
              resolveCopy={resolveCopy}
            />
          )}
        </section>
      )}
    </div>
  );
}
