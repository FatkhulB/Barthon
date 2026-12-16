---
name: barthon-python-engine
description: >-
  Use when editing anything under src/lib/python: PythonEngine (Pyodide CPython 3.12+), WorkerTransport seam,
  CPython harness (sandbox guard, ast.parse CodeShape, sys.settrace X-Ray, heap id() graph), lossless Python
  scanner, concise/typed style formatter, F4 Pythonic cycler, seeded mutator, or Lab/Notebook simulators.
---

# Barthon Python Engine

Spec: [`PRD.md §5`, `§12`](../../../PRD.md).

## Quick Reference
| Concern | Rule |
|---|---|
| Real CPython | Pyodide = CPython 3.12+ WASM (+ lazy `numpy` & `pandas`). Never emulate Python semantics in JS/TS. |
| Single door | All execution goes through `PythonEngine` (`run`, `reset`, `analyze`, `traceXRay`, `benchmark`, `fork`, `dispose`) above `WorkerTransport`. |
| One scanner | One lossless `scanPython()` (`tokens.map(t=>t.text).join("") === code`) for UI highlighting, Style toggle, and `F4` cycler. Unterminated strings/f-strings never throw. |
| Style toggle | `concise`/`typed` adjusts PEP-484 annotations & spacing only; string literals, f-strings, triple quotes, and `#` comments stay byte-identical. |
| X-Ray & Heap | Non-rewriting `sys.settrace` filtered strictly to `<barthon_user>` inside a `fork()` with `try...finally: sys.settrace(None)` and `maxSteps` cap. |
| Seeds | `mulberry32(hashSeed(seed))` — deterministic. Never `Math.random()`. |

## Invariants
1. Every `run` returns `{ok:true, stdout, value, valueType, dataframe?, locals, durationMs}` or `{ok:false, error:{code, message, lineno?, colOffset?}}`; timeouts report `code:"TIMEOUT"` and trigger transparent Worker re-boot + dataset replay.
2. Host/network/shell primitives (`js`, `pyodide_js`, `micropip`, `subprocess`, `os.system`, `socket`, `urllib`, `http`, `ctypes`, `open` outside `/sandbox`) are blocked in the CPython harness (`code:"BLOCKED"`).
3. `fork(mutation)` copies sandbox namespaces (`copy.deepcopy`) cleanly without mutating the learner's active sandbox.
