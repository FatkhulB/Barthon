import { BARTHON_HARNESS_PY } from "./harness.py";
import { BrowserWebWorkerTransport, NodeWorkerThreadTransport } from "./transport";
import {
  DEFAULT_TIMEOUT_MS,
  MAX_SCRIPT_LENGTH,
  type AnalyzeResult,
  type BenchmarkResult,
  type CodeShape,
  type DatasetSpec,
  type HeapGraphSnapshot,
  type LineageGraph,
  type PythonEngine,
  type RunErr,
  type RunOptions,
  type RunResult,
  type SeedMutation,
  type WorkerTransport,
  type XRayResult,
} from "./types";

function createSerializer(): <T>(fn: () => Promise<T>) => Promise<T> {
  let queue: Promise<void> = Promise.resolve();
  return <T>(fn: () => Promise<T>): Promise<T> => {
    const next = queue.then(fn, fn);
    queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };
}

function resolveTimeoutMs(timeoutMs?: number): number {
  const raw = timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!Number.isFinite(raw) || raw < 1) return DEFAULT_TIMEOUT_MS;
  return Math.floor(raw);
}

function validateScriptLength(code: string): RunErr | null {
  if (code.length > MAX_SCRIPT_LENGTH) {
    return {
      ok: false,
      durationMs: 0,
      error: {
        code: "BLOCKED",
        type: "ScriptLimitError",
        message: "SCRIPT_TOO_LONG",
      },
    };
  }
  return null;
}

function makeTimeoutErr(durationMs: number): RunErr {
  return {
    ok: false,
    durationMs,
    error: {
      code: "TIMEOUT",
      type: "TimeoutError",
      message: "EXECUTION_TIMEOUT",
    },
  };
}

function makeDisposedErr(): RunErr {
  return {
    ok: false,
    durationMs: 0,
    error: {
      code: "RUNTIME",
      type: "EngineDisposedError",
      message: "ENGINE_DISPOSED",
    },
  };
}

function emptyCodeShape(parseFailed = true, lineCount = 0): CodeShape {
  return {
    parseFailed,
    hasFunctionDef: false,
    functionNames: [],
    hasClassDef: false,
    hasComprehension: false,
    hasGenerator: false,
    hasDecorator: false,
    hasTryExcept: false,
    hasBareExcept: false,
    hasMutableDefault: false,
    hasEqNone: false,
    hasNanEquality: false,
    hasRangeLen: false,
    shadowedBuiltins: [],
    usesIterrows: false,
    usesPandas: false,
    usesNumpy: false,
    imports: [],
    calls: [],
    maxIfDepth: 0,
    onlyConstants: false,
    constants: [],
    lineCount,
  };
}

interface ForkConfig {
  forkId: string;
  baseSetupCode: string;
  baseMutationCode: string;
  baseRequiresPandas: boolean;
  snapshotWrites: string[];
  forkMutation?: SeedMutation;
}

/**
 * Single coordinator over `WorkerTransport` managing CPython WASM execution,
 * watchdog termination + transparent state replay, and isolated namespace forks.
 */
export class CoordinatorPythonEngine implements PythonEngine {
  private serialize = createSerializer();
  private booted = false;
  private generation = 0;
  private disposed = false;
  private dataset: DatasetSpec | null = null;
  private mutation: SeedMutation | undefined = undefined;
  private writesSinceReset: string[] = [];
  private needsPandas = false;
  private forkCounter = 0;

  constructor(private readonly transport: WorkerTransport) {}

  async boot(): Promise<void> {
    await this.serialize(() => this.ensureBooted());
  }

  private async ensureBooted(): Promise<void> {
    if (this.booted) return;
    const res = await this.transport.call<void>({
      type: "init",
      harnessCode: BARTHON_HARNESS_PY,
    });
    if (res.timedOut) {
      throw new Error("PYODIDE_INIT_TIMEOUT");
    }
    this.booted = true;
    this.generation++;
  }

  private async replayStateOnWorker(): Promise<void> {
    await this.ensureBooted();
    const setupCode = this.dataset?.setupCode ?? "";
    const mutationCode = this.mutation?.setupCode ?? "";
    const requiresPandas = Boolean(this.dataset?.requiresPandas) || this.needsPandas;
    if (setupCode.trim() || mutationCode.trim() || requiresPandas) {
      await this.transport.call<void>({
        type: "reset",
        setupCode,
        mutationCode,
        requiresPandas,
      });
    }
    for (const writeCode of this.writesSinceReset) {
      await this.transport.call<RunResult>({
        type: "run",
        code: writeCode,
        target: "active",
        countOps: false,
      });
    }
  }

  private async rebootAfterTimeout(): Promise<void> {
    this.booted = false;
    await this.replayStateOnWorker();
  }

  run(code: string, opts?: RunOptions): Promise<RunResult> {
    if (this.disposed) return Promise.resolve(makeDisposedErr());
    const lengthErr = validateScriptLength(code);
    if (lengthErr) return Promise.resolve(lengthErr);

    return this.serialize(async () => {
      if (this.disposed) return makeDisposedErr();
      const timeoutMs = resolveTimeoutMs(opts?.timeoutMs);
      const start = performance.now();
      try {
        if (!this.booted) {
          await this.replayStateOnWorker();
        }
        const res = await this.transport.call<RunResult>(
          {
            type: "run",
            code,
            target: "active",
            maxRows: opts?.maxRows,
            exprOnly: opts?.exprOnly,
            countOps: opts?.countOps,
          },
          timeoutMs,
        );
        const elapsed = Math.round(performance.now() - start);
        if (res.timedOut) {
          await this.rebootAfterTimeout();
          return makeTimeoutErr(elapsed);
        }
        if (res.value.ok && !opts?.exprOnly) {
          this.writesSinceReset.push(code);
          if (/\b(?:pandas|numpy)\b/.test(code)) {
            this.needsPandas = true;
          }
        }
        return res.value;
      } catch (err) {
        this.booted = false;
        return {
          ok: false,
          durationMs: Math.round(performance.now() - start),
          error: {
            code: "RUNTIME",
            type: "WorkerError",
            message: err instanceof Error ? err.message : String(err),
          },
        };
      }
    });
  }

  reset(dataset: DatasetSpec, mutation?: SeedMutation): Promise<void> {
    if (this.disposed) return Promise.reject(new Error("ENGINE_DISPOSED"));
    return this.serialize(async () => {
      if (this.disposed) throw new Error("ENGINE_DISPOSED");
      this.dataset = dataset;
      this.mutation = mutation;
      this.writesSinceReset = [];
      this.needsPandas = Boolean(dataset.requiresPandas);
      await this.ensureBooted();
      const res = await this.transport.call<void>({
        type: "reset",
        setupCode: dataset.setupCode,
        mutationCode: mutation?.setupCode ?? "",
        requiresPandas: this.needsPandas,
      });
      if (res.timedOut) {
        this.booted = false;
        throw new Error("RESET_TIMEOUT");
      }
    });
  }

  analyze(code: string): Promise<AnalyzeResult> {
    if (this.disposed) {
      return Promise.resolve({
        allowed: false,
        reason: "ENGINE_DISPOSED",
        shape: emptyCodeShape(true, code ? code.split("\n").length : 0),
      });
    }
    return this.serialize(async () => {
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      const res = await this.transport.call<AnalyzeResult>(
        { type: "analyze", code },
        DEFAULT_TIMEOUT_MS,
      );
      if (res.timedOut) {
        await this.rebootAfterTimeout();
        return {
          allowed: false,
          reason: "TIMEOUT",
          shape: emptyCodeShape(true, code ? code.split("\n").length : 0),
        };
      }
      return res.value;
    });
  }

  traceXRay(code: string, opts?: { maxSteps?: number }): Promise<XRayResult> {
    return this.traceXRayTarget(code, "active", opts);
  }

  private traceXRayTarget(
    code: string,
    target: string,
    opts?: { maxSteps?: number },
  ): Promise<XRayResult> {
    if (this.disposed) {
      return Promise.resolve({
        ok: false,
        error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
      });
    }
    const lengthErr = validateScriptLength(code);
    if (lengthErr) return Promise.resolve({ ok: false, error: lengthErr.error });

    return this.serialize(async () => {
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      const res = await this.transport.call<XRayResult>(
        { type: "trace_xray", code, maxSteps: opts?.maxSteps, target },
        DEFAULT_TIMEOUT_MS,
      );
      if (res.timedOut) {
        await this.rebootAfterTimeout();
        return {
          ok: false,
          error: { code: "TIMEOUT", type: "TimeoutError", message: "EXECUTION_TIMEOUT" },
        };
      }
      return res.value;
    });
  }

  extractAstLineage(code: string, datasetMetaJson: string): Promise<LineageGraph> {
    if (this.disposed) {
      return Promise.resolve({ links: [], totalCount: 0, overflowCount: 0, parseFailed: true });
    }
    return this.serialize(async () => {
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      const res = await this.transport.call<LineageGraph>(
        { type: "extract_lineage", code, datasetMetaJson },
        DEFAULT_TIMEOUT_MS,
      );
      if (res.timedOut) {
        await this.rebootAfterTimeout();
        return { links: [], totalCount: 0, overflowCount: 0, parseFailed: true };
      }
      return res.value;
    });
  }

  captureHeap(code: string): Promise<HeapGraphSnapshot> {
    return this.captureHeapTarget(code, "active");
  }

  private captureHeapTarget(code: string, target: string): Promise<HeapGraphSnapshot> {
    if (this.disposed) {
      return Promise.resolve({
        ok: false,
        error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
      });
    }
    const lengthErr = validateScriptLength(code);
    if (lengthErr) return Promise.resolve({ ok: false, error: lengthErr.error });

    return this.serialize(async () => {
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      const res = await this.transport.call<HeapGraphSnapshot>(
        { type: "capture_heap", code, target },
        DEFAULT_TIMEOUT_MS,
      );
      if (res.timedOut) {
        await this.rebootAfterTimeout();
        return {
          ok: false,
          error: { code: "TIMEOUT", type: "TimeoutError", message: "EXECUTION_TIMEOUT" },
        };
      }
      return res.value;
    });
  }

  benchmark(
    setup: string,
    slowCode: string,
    fastCode: string,
    sizes: number[],
  ): Promise<BenchmarkResult> {
    if (this.disposed) {
      return Promise.resolve({
        ok: false,
        error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
      });
    }
    return this.serialize(async () => {
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      const res = await this.transport.call<BenchmarkResult>(
        { type: "benchmark", setup, slowCode, fastCode, sizes },
        DEFAULT_TIMEOUT_MS * 2,
      );
      if (res.timedOut) {
        await this.rebootAfterTimeout();
        return {
          ok: false,
          error: { code: "TIMEOUT", type: "TimeoutError", message: "EXECUTION_TIMEOUT" },
        };
      }
      return res.value;
    });
  }

  fork(mutation?: SeedMutation): Promise<PythonEngine> {
    if (this.disposed) return Promise.reject(new Error("ENGINE_DISPOSED"));
    return this.serialize(async () => {
      if (this.disposed) throw new Error("ENGINE_DISPOSED");
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      const forkId = `__barthon_fork_${++this.forkCounter}`;
      const cfg: ForkConfig = {
        forkId,
        baseSetupCode: this.dataset?.setupCode ?? "",
        baseMutationCode: this.mutation?.setupCode ?? "",
        baseRequiresPandas: Boolean(this.dataset?.requiresPandas) || this.needsPandas,
        snapshotWrites: [...this.writesSinceReset],
        forkMutation: mutation,
      };
      await this.transport.call<void>({
        type: "create_fork",
        forkId,
        source: "active",
        mutationCode: mutation?.setupCode ?? "",
        requiresPandas: cfg.baseRequiresPandas,
      });
      return this.createForkHandle(cfg, this.generation);
    });
  }

  private createForkHandle(cfg: ForkConfig, initialGen: number): PythonEngine {
    let forkDisposed = false;
    let builtAtGen = initialGen;
    const forkWrites: string[] = [];

    const ensureForkBuilt = async () => {
      if (!this.booted) {
        await this.replayStateOnWorker();
      }
      if (builtAtGen === this.generation) return;
      await this.transport.call<void>({
        type: "create_fork",
        forkId: cfg.forkId,
        source: "snapshot",
        baseSetupCode: cfg.baseSetupCode,
        baseMutationCode: cfg.baseMutationCode,
        mutationCode: cfg.forkMutation?.setupCode ?? "",
        replayWrites: cfg.snapshotWrites,
        requiresPandas: cfg.baseRequiresPandas,
      });
      for (const fw of forkWrites) {
        await this.transport.call<RunResult>({
          type: "run",
          code: fw,
          target: cfg.forkId,
          countOps: false,
        });
      }
      builtAtGen = this.generation;
    };

    const forkedEngine: PythonEngine = {
      run: (code, opts) => {
        if (forkDisposed || this.disposed) return Promise.resolve(makeDisposedErr());
        const lengthErr = validateScriptLength(code);
        if (lengthErr) return Promise.resolve(lengthErr);

        return this.serialize(async () => {
          if (forkDisposed || this.disposed) return makeDisposedErr();
          const timeoutMs = resolveTimeoutMs(opts?.timeoutMs);
          const start = performance.now();
          try {
            await ensureForkBuilt();
            const res = await this.transport.call<RunResult>(
              {
                type: "run",
                code,
                target: cfg.forkId,
                maxRows: opts?.maxRows,
                exprOnly: opts?.exprOnly,
                countOps: opts?.countOps,
              },
              timeoutMs,
            );
            const elapsed = Math.round(performance.now() - start);
            if (res.timedOut) {
              await this.rebootAfterTimeout();
              return makeTimeoutErr(elapsed);
            }
            if (res.value.ok && !opts?.exprOnly) {
              forkWrites.push(code);
            }
            return res.value;
          } catch (err) {
            this.booted = false;
            return {
              ok: false,
              durationMs: Math.round(performance.now() - start),
              error: {
                code: "RUNTIME",
                type: "WorkerError",
                message: err instanceof Error ? err.message : String(err),
              },
            };
          }
        });
      },

      reset: (dataset, mutation) => {
        if (forkDisposed || this.disposed) return Promise.reject(new Error("ENGINE_DISPOSED"));
        return this.serialize(async () => {
          if (forkDisposed || this.disposed) throw new Error("ENGINE_DISPOSED");
          if (!this.booted) await this.replayStateOnWorker();
          cfg.baseSetupCode = dataset.setupCode;
          cfg.baseMutationCode = mutation?.setupCode ?? "";
          cfg.baseRequiresPandas = Boolean(dataset.requiresPandas);
          cfg.snapshotWrites = [];
          cfg.forkMutation = mutation;
          forkWrites.length = 0;
          await this.transport.call<void>({ type: "drop_fork", forkId: cfg.forkId });
          await this.transport.call<void>({
            type: "create_fork",
            forkId: cfg.forkId,
            source: "empty",
            mutationCode: `${dataset.setupCode}\n${mutation?.setupCode ?? ""}`,
            requiresPandas: cfg.baseRequiresPandas,
          });
          builtAtGen = this.generation;
        });
      },

      analyze: (code) => this.analyze(code),
      traceXRay: (code, opts) => {
        if (forkDisposed || this.disposed) {
          return Promise.resolve({
            ok: false,
            error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
          });
        }
        return this.serialize(async () => {
          if (forkDisposed || this.disposed) {
            return {
              ok: false,
              error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
            };
          }
          await ensureForkBuilt();
          const res = await this.transport.call<XRayResult>(
            { type: "trace_xray", code, maxSteps: opts?.maxSteps, target: cfg.forkId },
            DEFAULT_TIMEOUT_MS,
          );
          if (res.timedOut) {
            await this.rebootAfterTimeout();
            return {
              ok: false,
              error: { code: "TIMEOUT", type: "TimeoutError", message: "EXECUTION_TIMEOUT" },
            };
          }
          return res.value;
        });
      },
      extractAstLineage: (code, datasetMetaJson) =>
        this.extractAstLineage(code, datasetMetaJson),
      captureHeap: (code) => {
        if (forkDisposed || this.disposed) {
          return Promise.resolve({
            ok: false,
            error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
          });
        }
        return this.serialize(async () => {
          if (forkDisposed || this.disposed) {
            return {
              ok: false,
              error: { code: "RUNTIME", type: "EngineDisposedError", message: "ENGINE_DISPOSED" },
            };
          }
          await ensureForkBuilt();
          const res = await this.transport.call<HeapGraphSnapshot>(
            { type: "capture_heap", code, target: cfg.forkId },
            DEFAULT_TIMEOUT_MS,
          );
          if (res.timedOut) {
            await this.rebootAfterTimeout();
            return {
              ok: false,
              error: { code: "TIMEOUT", type: "TimeoutError", message: "EXECUTION_TIMEOUT" },
            };
          }
          return res.value;
        });
      },
      benchmark: (setup, slowCode, fastCode, sizes) =>
        this.benchmark(setup, slowCode, fastCode, sizes),

      fork: (nextMutation) => {
        if (forkDisposed || this.disposed) return Promise.reject(new Error("ENGINE_DISPOSED"));
        return this.serialize(async () => {
          if (forkDisposed || this.disposed) throw new Error("ENGINE_DISPOSED");
          await ensureForkBuilt();
          const childId = `__barthon_fork_${++this.forkCounter}`;
          const childCfg: ForkConfig = {
            forkId: childId,
            baseSetupCode: cfg.baseSetupCode,
            baseMutationCode: cfg.baseMutationCode,
            baseRequiresPandas: cfg.baseRequiresPandas,
            snapshotWrites: [...cfg.snapshotWrites, ...forkWrites],
            forkMutation: nextMutation ?? cfg.forkMutation,
          };
          await this.transport.call<void>({
            type: "create_fork",
            forkId: childId,
            source: cfg.forkId,
            mutationCode: nextMutation?.setupCode ?? "",
            requiresPandas: childCfg.baseRequiresPandas,
          });
          return this.createForkHandle(childCfg, this.generation);
        });
      },

      dispose: async () => {
        if (forkDisposed) return;
        forkDisposed = true;
        if (this.disposed || !this.booted) return;
        await this.serialize(async () => {
          if (this.disposed || !this.booted) return;
          try {
            await this.transport.call<void>({ type: "drop_fork", forkId: cfg.forkId });
          } catch {
            // Ignore cleanup failure if worker was terminated.
          }
        });
      },
    };

    return forkedEngine;
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    this.booted = false;
    await this.transport.dispose();
  }
}

let browserSingletonPromise: Promise<CoordinatorPythonEngine> | null = null;

/**
 * Creates a Node.js `worker_threads`-backed `PythonEngine` for Vitest and server execution.
 */
export async function createNodeEngine(): Promise<PythonEngine> {
  const engine = new CoordinatorPythonEngine(new NodeWorkerThreadTransport());
  await engine.boot();
  return engine;
}

/**
 * Creates a fresh browser Web Worker-backed `PythonEngine`.
 */
export async function createBrowserEngine(): Promise<PythonEngine> {
  const engine = new CoordinatorPythonEngine(new BrowserWebWorkerTransport());
  await engine.boot();
  return engine;
}

/**
 * Returns the shared browser singleton `PythonEngine`, clearing cached state if boot fails.
 */
export async function getBrowserEngine(): Promise<PythonEngine> {
  if (!browserSingletonPromise) {
    const instance = new CoordinatorPythonEngine(new BrowserWebWorkerTransport());
    browserSingletonPromise = instance
      .boot()
      .then(() => instance)
      .catch((err) => {
        browserSingletonPromise = null;
        throw err;
      });
  }
  const engine = await browserSingletonPromise;
  return {
    run: (code, opts) => engine.run(code, opts),
    reset: (dataset, mutation) => engine.reset(dataset, mutation),
    analyze: (code) => engine.analyze(code),
    traceXRay: (code, opts) => engine.traceXRay(code, opts),
    extractAstLineage: (code, datasetMetaJson) =>
      engine.extractAstLineage(code, datasetMetaJson),
    captureHeap: (code) => engine.captureHeap(code),
    benchmark: (setup, slowCode, fastCode, sizes) =>
      engine.benchmark(setup, slowCode, fastCode, sizes),
    fork: (mutation) => engine.fork(mutation),
    dispose: async () => {
      browserSingletonPromise = null;
      await engine.dispose();
    },
  };
}
