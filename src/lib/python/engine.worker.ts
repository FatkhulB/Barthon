/// <reference lib="webworker" />

interface PyodideInstance {
  runPython: (code: string) => unknown;
  loadPackage: (names: string | string[]) => Promise<void>;
  globals: { get: (name: string) => unknown };
}

type WorkerMessage =
  | { id: number; type: "init"; harnessCode: string }
  | { id: number; type: "reset"; setupCode: string; mutationCode?: string; requiresPandas?: boolean }
  | {
      id: number;
      type: "run";
      code: string;
      target?: string;
      maxRows?: number;
      exprOnly?: boolean;
      countOps?: boolean;
    }
  | { id: number; type: "analyze"; code: string }
  | {
      id: number;
      type: "create_fork";
      forkId: string;
      source?: string;
      mutationCode?: string;
      replayWrites?: string[];
      baseSetupCode?: string;
      baseMutationCode?: string;
      requiresPandas?: boolean;
    }
  | { id: number; type: "drop_fork"; forkId: string }
  | { id: number; type: "trace_xray"; code: string; maxSteps?: number; target?: string }
  | { id: number; type: "extract_lineage"; code: string; datasetMetaJson: string }
  | { id: number; type: "capture_heap"; code: string; target?: string }
  | { id: number; type: "benchmark"; setup: string; slowCode: string; fastCode: string; sizes: number[] };

let pyodide: PyodideInstance | null = null;
let pandasLoaded = false;
let mutex: Promise<void> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutex.then(fn, fn);
  mutex = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function codeNeedsScientificStack(code: string): boolean {
  return /\b(?:pandas|numpy)\b/.test(code);
}

async function ensurePyodide(harnessCode: string): Promise<PyodideInstance> {
  if (!pyodide) {
    const pyodideJsUrl = new URL("/pyodide/pyodide.js", self.location.origin).toString();
    importScripts(pyodideJsUrl);
    const loader = (
      globalThis as unknown as {
        loadPyodide: (opts: {
          indexURL: string;
          stdout?: (s: string) => void;
          stderr?: (s: string) => void;
        }) => Promise<PyodideInstance>;
      }
    ).loadPyodide;
    const instance = await loader({
      indexURL: new URL("/pyodide/", self.location.origin).toString(),
      stdout: () => {},
      stderr: () => {},
    });
    instance.runPython(harnessCode);
    callPy(instance, "barthon_init");
    pyodide = instance;
  }
  return pyodide;
}

async function ensureScientificStack(instance: PyodideInstance): Promise<void> {
  if (pandasLoaded) return;
  await instance.loadPackage(["numpy", "pandas"]);
  pandasLoaded = true;
}

function callPy(instance: PyodideInstance, fnName: string, ...args: unknown[]): string {
  const fn = instance.globals.get(fnName) as (...a: unknown[]) => unknown;
  const out = fn(...args);
  return typeof out === "string" ? out : JSON.stringify(out);
}

async function handleRequest(msg: WorkerMessage): Promise<unknown> {
  if (msg.type === "init") {
    await ensurePyodide(msg.harnessCode);
    return undefined;
  }
  if (!pyodide) {
    throw new Error("PYODIDE_NOT_INITIALIZED");
  }

  switch (msg.type) {
    case "reset": {
      if (msg.requiresPandas || codeNeedsScientificStack(msg.setupCode)) {
        await ensureScientificStack(pyodide);
      }
      callPy(pyodide, "barthon_reset", msg.setupCode, msg.mutationCode ?? "");
      return undefined;
    }
    case "run": {
      if (codeNeedsScientificStack(msg.code)) {
        await ensureScientificStack(pyodide);
      }
      const raw = callPy(
        pyodide,
        "barthon_run",
        msg.code,
        msg.target ?? "active",
        msg.maxRows ?? 1000,
        Boolean(msg.exprOnly),
        msg.countOps ?? true,
      );
      return JSON.parse(raw);
    }
    case "analyze": {
      const raw = callPy(pyodide, "barthon_analyze", msg.code);
      return JSON.parse(raw);
    }
    case "create_fork": {
      if (
        msg.requiresPandas ||
        codeNeedsScientificStack(msg.mutationCode ?? "") ||
        codeNeedsScientificStack(msg.baseSetupCode ?? "")
      ) {
        await ensureScientificStack(pyodide);
      }
      callPy(
        pyodide,
        "barthon_create_fork",
        msg.forkId,
        msg.source ?? "active",
        msg.mutationCode ?? "",
        msg.replayWrites ?? [],
        msg.baseSetupCode ?? "",
        msg.baseMutationCode ?? "",
      );
      return undefined;
    }
    case "drop_fork": {
      callPy(pyodide, "barthon_drop_fork", msg.forkId);
      return undefined;
    }
    case "trace_xray": {
      if (codeNeedsScientificStack(msg.code)) {
        await ensureScientificStack(pyodide);
      }
      const raw = callPy(
        pyodide,
        "barthon_trace_xray",
        msg.code,
        msg.maxSteps ?? 200,
        msg.target ?? "active",
      );
      return JSON.parse(raw);
    }
    case "extract_lineage": {
      const raw = callPy(pyodide, "barthon_extract_lineage", msg.code, msg.datasetMetaJson);
      return JSON.parse(raw);
    }
    case "capture_heap": {
      if (codeNeedsScientificStack(msg.code)) {
        await ensureScientificStack(pyodide);
      }
      const raw = callPy(pyodide, "barthon_capture_heap", msg.code, msg.target ?? "active");
      return JSON.parse(raw);
    }
    case "benchmark": {
      if (
        codeNeedsScientificStack(msg.setup) ||
        codeNeedsScientificStack(msg.slowCode) ||
        codeNeedsScientificStack(msg.fastCode)
      ) {
        await ensureScientificStack(pyodide);
      }
      const raw = callPy(
        pyodide,
        "barthon_benchmark",
        msg.setup,
        msg.slowCode,
        msg.fastCode,
        msg.sizes,
      );
      return JSON.parse(raw);
    }
  }
}

self.addEventListener("message", async (ev: MessageEvent<WorkerMessage>) => {
  const msg = ev.data;
  if (!msg || typeof msg.id !== "number") return;
  try {
    const result = await enqueue(() => handleRequest(msg));
    self.postMessage({ id: msg.id, ok: true, result });
  } catch (err) {
    self.postMessage({
      id: msg.id,
      ok: false,
      message: err instanceof Error ? err.message : String(err),
    });
  }
});
