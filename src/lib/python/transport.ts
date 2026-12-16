import type { WorkerTransport } from "./types";

interface RpcResponse {
  id?: number;
  ok?: boolean;
  result?: unknown;
  message?: string;
}

interface RpcPending {
  resolve: (value: { timedOut: false; value: unknown } | { timedOut: true }) => void;
  reject: (reason: Error) => void;
  timer?: ReturnType<typeof setTimeout>;
}

interface WorkerHandle {
  postMessage: (msg: Record<string, unknown>) => void;
  terminate: () => void | Promise<unknown>;
}

interface RpcHostAdapter {
  spawn: (
    onMessage: (data: RpcResponse) => void,
    onCrash: (err: Error) => void,
  ) => Promise<WorkerHandle>;
}

class SharedWorkerTransport implements WorkerTransport {
  private handle: WorkerHandle | null = null;
  private spawnPromise: Promise<WorkerHandle> | null = null;
  private nextId = 1;
  private pending = new Map<number, RpcPending>();
  private disposed = false;

  constructor(private readonly adapter: RpcHostAdapter) {}

  private async ensureHandle(): Promise<WorkerHandle> {
    if (this.disposed) {
      throw new Error("TRANSPORT_DISPOSED");
    }
    if (this.handle) return this.handle;
    if (!this.spawnPromise) {
      this.spawnPromise = this.adapter
        .spawn(
          (msg) => this.handleMessage(msg),
          (err) => this.handleCrash(err),
        )
        .then((h) => {
          this.handle = h;
          this.spawnPromise = null;
          return h;
        })
        .catch((err) => {
          this.spawnPromise = null;
          throw err;
        });
    }
    return this.spawnPromise;
  }

  private handleMessage(data: RpcResponse): void {
    if (!data || typeof data.id !== "number") return;
    const entry = this.pending.get(data.id);
    if (!entry) return;
    this.pending.delete(data.id);
    if (entry.timer) clearTimeout(entry.timer);
    if (data.ok) {
      entry.resolve({ timedOut: false, value: data.result });
    } else {
      entry.reject(new Error(data.message ?? "WORKER_ERROR"));
    }
  }

  private handleCrash(err: Error): void {
    const h = this.handle;
    this.handle = null;
    if (h) {
      void Promise.resolve(h.terminate()).catch(() => undefined);
    }
    this.failAll(err);
  }

  private failAll(err: Error): void {
    for (const [id, entry] of this.pending.entries()) {
      this.pending.delete(id);
      if (entry.timer) clearTimeout(entry.timer);
      entry.reject(err);
    }
  }

  async call<T>(
    payload: Record<string, unknown>,
    timeoutMs?: number,
  ): Promise<{ timedOut: false; value: T } | { timedOut: true }> {
    const h = await this.ensureHandle();
    const id = this.nextId++;

    return new Promise((resolve, reject) => {
      const entry: RpcPending = {
        resolve: resolve as RpcPending["resolve"],
        reject,
      };
      if (timeoutMs !== undefined && Number.isFinite(timeoutMs) && timeoutMs > 0) {
        entry.timer = setTimeout(() => {
          this.pending.delete(id);
          void this.terminate().then(() => resolve({ timedOut: true }));
        }, timeoutMs);
      }
      this.pending.set(id, entry);
      try {
        h.postMessage({ ...payload, id });
      } catch (err) {
        this.pending.delete(id);
        if (entry.timer) clearTimeout(entry.timer);
        reject(err instanceof Error ? err : new Error("WORKER_POST_FAILED"));
      }
    });
  }

  async terminate(): Promise<void> {
    const h = this.handle;
    this.handle = null;
    this.spawnPromise = null;
    this.failAll(new Error("WORKER_TERMINATED"));
    if (h) {
      await Promise.resolve(h.terminate());
    }
  }

  async dispose(): Promise<void> {
    this.disposed = true;
    await this.terminate();
  }
}

/**
 * Browser Web Worker transport backed by `engine.worker.ts`.
 */
export class BrowserWebWorkerTransport extends SharedWorkerTransport {
  constructor() {
    super({
      spawn: async (onMessage, onCrash) => {
        if (typeof Worker === "undefined") {
          throw new Error("WORKER_UNAVAILABLE");
        }
        const worker = new Worker(new URL("./engine.worker.ts", import.meta.url));
        worker.addEventListener("message", (ev: MessageEvent<RpcResponse>) => {
          onMessage(ev.data);
        });
        worker.addEventListener("error", (ev) => {
          onCrash(new Error(ev.message || "WORKER_CRASH"));
        });
        worker.addEventListener("messageerror", () => {
          onCrash(new Error("WORKER_MESSAGE_ERROR"));
        });
        return {
          postMessage: (msg) => worker.postMessage(msg),
          terminate: () => worker.terminate(),
        };
      },
    });
  }
}

/**
 * Node.js `node:worker_threads` transport for Vitest and server-side execution.
 */
export class NodeWorkerThreadTransport extends SharedWorkerTransport {
  constructor() {
    super({
      spawn: async (onMessage, onCrash) => {
        const [{ Worker }, fs, path, { pathToFileURL }] = await Promise.all([
          import(/* webpackIgnore: true */ "node:worker_threads"),
          import(/* webpackIgnore: true */ "node:fs"),
          import(/* webpackIgnore: true */ "node:path"),
          import(/* webpackIgnore: true */ "node:url"),
        ]);

        const publicPyodide = path.resolve(process.cwd(), "public", "pyodide");
        const pyodideDir = fs.existsSync(path.join(publicPyodide, "pyodide.mjs"))
          ? publicPyodide
          : path.resolve(process.cwd(), "node_modules", "pyodide");

        const entryPath = path.resolve(
          process.cwd(),
          "src",
          "lib",
          "python",
          "node-worker-entry.mjs",
        );

        const worker = new Worker(pathToFileURL(entryPath), {
          workerData: { pyodideDir },
        });
        worker.on("message", (msg: RpcResponse) => onMessage(msg));
        worker.on("error", (err) => {
          onCrash(err instanceof Error ? err : new Error("WORKER_ERROR"));
        });
        worker.on("exit", (code) => {
          if (code !== 0) {
            onCrash(new Error(`WORKER_EXITED_${code}`));
          }
        });
        return {
          postMessage: (msg) => worker.postMessage(msg),
          terminate: () => worker.terminate(),
        };
      },
    });
  }
}
