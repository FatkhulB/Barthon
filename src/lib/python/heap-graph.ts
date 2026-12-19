import type { HeapGraphSnapshot, PythonEngine } from "./types";

/**
 * Captures CPython `id()` object identities across stack frames and heap containers
 * inside an isolated sandbox clone, distinguishing aliasing (`b = a`), shallow copy
 * (`a.copy()`), and `copy.deepcopy(a)`.
 */
export async function captureHeapGraph(
  engine: PythonEngine,
  code: string,
): Promise<HeapGraphSnapshot> {
  if (!engine.captureHeap) {
    return {
      ok: false,
      error: {
        code: "RUNTIME",
        type: "UnsupportedEngineError",
        message: "HEAP_CAPTURE_UNSUPPORTED",
      },
    };
  }
  return engine.captureHeap(code);
}
