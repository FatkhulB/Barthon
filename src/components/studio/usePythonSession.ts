"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  getBrowserEngine,
  type DatasetSpec,
  type GradingSpec,
  type HintStage,
  type PythonEngine,
  type StyleAnnotationHints,
  type StyleMode,
} from "@/lib/python";
import {
  createPythonSession,
  pythonSessionReducer,
  requestSessionHint,
  runSessionCode,
  runSessionGrade,
  runSessionXRay,
} from "@/lib/studio";

export interface UsePythonSessionOptions {
  initialCode: string;
  dataset: DatasetSpec;
  spec?: GradingSpec;
  styleMode?: StyleMode;
  styleHints?: StyleAnnotationHints;
  seed?: string;
}

export function usePythonSession(opts: UsePythonSessionOptions) {
  const [state, dispatch] = useReducer(
    pythonSessionReducer,
    opts,
    (init) =>
      createPythonSession({
        initialCode: init.initialCode,
        dataset: init.dataset,
        spec: init.spec,
        styleMode: init.styleMode,
        styleHints: init.styleHints,
      }),
  );
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const engineRef = useRef<PythonEngine | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const ensureEngine = useCallback(async () => {
    if (engineRef.current) return engineRef.current;
    try {
      const engine = await getBrowserEngine();
      engineRef.current = engine;
      setEngineReady(true);
      setEngineError(null);
      return engine;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat runtime CPython.";
      setEngineError(msg);
      throw err;
    }
  }, []);

  useEffect(() => {
    let active = true;
    ensureEngine()
      .then((engine) => engine.reset(opts.dataset))
      .catch(() => {
        if (active) setEngineReady(false);
      });
    return () => {
      active = false;
    };
  }, [ensureEngine, opts.dataset]);

  const run = useCallback(async () => {
    dispatch({ type: "SET_STATUS", status: "running" });
    try {
      const engine = await ensureEngine();
      const next = await runSessionCode(engine, stateRef.current);
      if (next.lastResult) {
        dispatch({ type: "RUN_COMPLETE", result: next.lastResult, lineage: next.lineage });
      }
      return next.lastResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Eksekusi gagal.";
      dispatch({
        type: "RUN_COMPLETE",
        result: {
          ok: false,
          durationMs: 0,
          error: { code: "RUNTIME", type: "EngineError", message },
        },
      });
      return undefined;
    }
  }, [ensureEngine]);

  const grade = useCallback(
    async (seedOverride?: string) => {
      if (!stateRef.current.spec) return undefined;
      dispatch({ type: "SET_STATUS", status: "grading" });
      try {
        const engine = await ensureEngine();
        const next = await runSessionGrade(
          engine,
          stateRef.current,
          seedOverride ?? opts.seed ?? "default",
        );
        if (next.lastReport) {
          dispatch({ type: "GRADE_COMPLETE", report: next.lastReport });
        }
        return next.lastReport;
      } catch {
        dispatch({ type: "SET_STATUS", status: "idle" });
        return undefined;
      }
    },
    [ensureEngine, opts.seed],
  );

  const traceXRay = useCallback(async () => {
    dispatch({ type: "SET_STATUS", status: "tracing" });
    try {
      const engine = await ensureEngine();
      const next = await runSessionXRay(engine, stateRef.current);
      if (next.xray) {
        dispatch({ type: "XRAY_COMPLETE", xray: next.xray, heap: next.heap });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Trace gagal.";
      dispatch({
        type: "XRAY_COMPLETE",
        xray: { ok: false, error: { code: "RUNTIME", type: "TraceError", message } },
      });
    }
  }, [ensureEngine]);

  const requestHint = useCallback((stage: HintStage) => {
    const next = requestSessionHint(stateRef.current, stage);
    dispatch({ type: "HINT_REQUESTED", stage, hint: next.lastHint });
    return next.lastHint;
  }, []);

  const reset = useCallback(
    async (next?: { initialCode?: string; dataset?: DatasetSpec; spec?: GradingSpec }) => {
      dispatch({ type: "RESET", ...next });
      if (engineRef.current && (next?.dataset ?? opts.dataset)) {
        await engineRef.current.reset(next?.dataset ?? opts.dataset);
      }
    },
    [opts.dataset],
  );

  return {
    state,
    dispatch,
    engineReady,
    engineError,
    ensureEngine,
    run,
    grade,
    traceXRay,
    requestHint,
    reset,
  };
}
