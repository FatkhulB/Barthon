"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Play, RotateCcw } from "lucide-react";
import { defaultCatalog } from "@/data";
import type { PlaybookEntry } from "@/lib/catalog";
import { getBrowserEngine, type RunResult } from "@/lib/python";
import { OutputInspector, PythonEditor } from "@/components/studio";

export function PlaybookSandbox({ entry }: { entry: PlaybookEntry }) {
  const dataset = useMemo(() => defaultCatalog.dataset(entry.datasetId), [entry.datasetId]);
  const [code, setCode] = useState(entry.exampleCode);
  const [cursor, setCursor] = useState(entry.exampleCode.length);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | undefined>(undefined);

  const handleRun = async () => {
    setRunning(true);
    try {
      const engine = await getBrowserEngine();
      await engine.reset(dataset);
      const res = await engine.run(code);
      setResult(res);
    } catch (err) {
      setResult({
        ok: false,
        durationMs: 0,
        error: {
          code: "RUNTIME",
          type: "EngineError",
          message: err instanceof Error ? err.message : "Gagal menjalankan sandbox.",
        },
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[var(--color-foreground)]">
          Sandbox Interaktif · {dataset.title}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCode(entry.exampleCode);
              setCursor(entry.exampleCode.length);
              setResult(undefined);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            disabled={running}
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Jalankan
          </button>
        </div>
      </div>

      <PythonEditor
        code={code}
        cursor={cursor}
        dataset={dataset}
        minRows={4}
        onChange={(next, pos) => {
          setCode(next);
          setCursor(pos);
        }}
        onCursorChange={setCursor}
        onRun={handleRun}
        onFormat={() => undefined}
        onToggleXRay={() => undefined}
        onCycleF4={() => undefined}
        onUndo={() => undefined}
        onRedo={() => undefined}
      />

      <OutputInspector result={result} />
    </div>
  );
}
