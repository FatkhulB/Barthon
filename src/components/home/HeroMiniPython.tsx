"use client";

import React, { useState } from "react";
import { Loader2, Play, Sparkles, Terminal } from "lucide-react";
import { getBrowserEngine, type RunResult } from "@/lib/python";

const DEFAULT_SNIPPET = `pesanan = [18000, 22000, 15000, 30000]
diskon = [p * 0.9 for p in pesanan if p >= 20000]
total = sum(diskon)
print(f"Total promo: Rp {total:,.0f}")
total`;

export function HeroMiniPython() {
  const [code, setCode] = useState(DEFAULT_SNIPPET);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);

  const handleRun = async () => {
    setRunning(true);
    try {
      const engine = await getBrowserEngine();
      await engine.reset({
        id: "hero-demo",
        title: "Hero Demo",
        setupCode: "",
        tables: [],
        variables: [],
      });
      const res = await engine.run(code);
      setResult(res);
    } catch (err) {
      setResult({
        ok: false,
        durationMs: 0,
        error: {
          code: "RUNTIME",
          type: "EngineError",
          message: err instanceof Error ? err.message : "Gagal memuat Pyodide.",
        },
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xl">
      <div className="flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-header-surface)] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-[var(--color-foreground)]">
          <Terminal className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
          <span>CPython 3.13 WASM Sandbox</span>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={handleRun}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-[var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Jalankan Live
        </button>
      </div>

      <textarea
        aria-label="Editor demo Python Barthon"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        rows={5}
        className="tabular-cell w-full resize-none bg-[var(--color-card)] p-4 font-mono text-xs leading-6 text-[var(--color-foreground)] outline-none"
      />

      <div className="border-t border-[var(--color-border)] bg-[var(--color-sheet-surface)] px-4 py-3 text-xs">
        {!result ? (
          <div className="flex items-center justify-between text-[var(--color-muted-foreground)]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
              Pratinjau instan: Total promo: Rp 46,800
            </span>
            <span className="tabular-cell text-[11px]">100% di browser</span>
          </div>
        ) : result.ok ? (
          <div className="space-y-1">
            <div className="tabular-cell flex items-center justify-between text-[10px] font-bold text-[var(--color-success)] uppercase">
              <span>Sukses · {result.opCount} ops</span>
              <span>{result.durationMs} ms</span>
            </div>
            <pre className="tabular-cell m-0 whitespace-pre-wrap text-[var(--color-foreground)]">
              {result.stdout || result.valueJson || "(selesai)"}
            </pre>
          </div>
        ) : (
          <p className="tabular-cell text-[var(--color-destructive)]">
            {result.error.type}: {result.error.message}
          </p>
        )}
      </div>
    </div>
  );
}
