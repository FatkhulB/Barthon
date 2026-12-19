import { parentPort, workerData } from "node:worker_threads";
import path from "node:path";
import { pathToFileURL } from "node:url";

let pyodide = null;
let pandasLoaded = false;
let mutex = Promise.resolve();

function enqueue(fn) {
  const next = mutex.then(fn, fn);
  mutex = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function codeNeedsScientificStack(code) {
  return /\b(?:pandas|numpy)\b/.test(code);
}

function callPy(instance, fnName, ...args) {
  const fn = instance.globals.get(fnName);
  const out = fn(...args);
  return typeof out === "string" ? out : JSON.stringify(out);
}

async function ensurePyodide(harnessCode) {
  if (!pyodide) {
    const pyodideDir = workerData.pyodideDir;
    const modUrl = pathToFileURL(path.join(pyodideDir, "pyodide.mjs")).href;
    const mod = await import(modUrl);
    const indexURL = pyodideDir.endsWith(path.sep) ? pyodideDir : pyodideDir + path.sep;
    const instance = await mod.loadPyodide({
      indexURL,
      stdout: () => {},
      stderr: () => {},
    });
    instance.runPython(harnessCode);
    callPy(instance, "barthon_init");
    pyodide = instance;
  }
  return pyodide;
}

async function ensureScientificStack(instance) {
  if (pandasLoaded) return;
  await instance.loadPackage(["numpy", "pandas"]);
  pandasLoaded = true;
}

async function handleRequest(msg) {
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
    default:
      throw new Error(`UNKNOWN_REQUEST_TYPE:${msg.type}`);
  }
}

if (parentPort) {
  parentPort.on("message", async (msg) => {
    if (!msg || typeof msg.id !== "number") return;
    try {
      const result = await enqueue(() => handleRequest(msg));
      parentPort.postMessage({ id: msg.id, ok: true, result });
    } catch (err) {
      parentPort.postMessage({
        id: msg.id,
        ok: false,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });
}
