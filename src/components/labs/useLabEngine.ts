"use client";

import { useCallback, useState } from "react";
import { getBrowserEngine, type DatasetSpec, type PythonEngine } from "@/lib/python";

export function useLabEngine() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withEngine = useCallback(
    async <T,>(dataset: DatasetSpec, fn: (engine: PythonEngine) => Promise<T>): Promise<T | undefined> => {
      setBusy(true);
      setError(null);
      try {
        const engine = await getBrowserEngine();
        await engine.reset(dataset);
        return await fn(engine);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menjalankan lab di CPython.");
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return { busy, error, withEngine };
}
