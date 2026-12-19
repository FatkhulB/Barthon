# Task 2 Spike Notes — Pyodide CPython WASM + `numpy`/`pandas` in Node & Next.js 15

**Date:** 2026-12-16
**Pyodide version:** `0.29.5` (CPython `3.13.2`, Emscripten `4.0.9`, ABI `2025_0`)
**Packages verified:** `numpy==2.2.5`, `pandas==2.3.3` (+ transitive deps `python-dateutil==2.9.0.post0`, `pytz==2025.2`, `six==1.17.0`)

---

## 1. Asset Staging & Offline Wheel Cache (`scripts/prepare-pyodide.mjs`)

- `node_modules/pyodide/` ships only the core runtime (`pyodide.asm.js`, `pyodide.asm.wasm`, `pyodide.mjs`, `pyodide.js`, `python_stdlib.zip`, `pyodide-lock.json`); `.whl` files are referenced by `pyodide-lock.json` relative to `packageBaseUrl` (`indexURL`).
- Created `scripts/prepare-pyodide.mjs` (wired to `package.json` `"prepare:pyodide"` and `"postinstall"`):
  1. Copies the 6 core runtime files from `node_modules/pyodide/` to `public/pyodide/` (git-ignored).
  2. Resolves transitive dependencies of `["numpy", "pandas"]` from `pyodide-lock.json` (`numpy`, `pandas`, `python-dateutil`, `pytz`, `six`).
  3. Downloads missing/stale wheels once with SHA-256 verification into `.cache/pyodide-wheels/` (git-ignored) and copies them to `public/pyodide/`.
  4. Subsequent runs verify SHA-256 against `.cache/pyodide-wheels/` and run completely offline.

---

## 2. Node (`node:worker_threads`) Verification

Tested in isolated `node:worker_threads` loading `public/pyodide/pyodide.mjs` via `pathToFileURL(...)` with `indexURL: public/pyodide/`:

| Benchmark | Measured Result | Target |
|---|---|---|
| Pyodide worker cold boot (`loadPyodide`) | **896 ms** | < 2000 ms |
| Simple Python execution (`sum(x * 2 for x in range(100))`) | **0.48 ms** | < 30 ms |
| Lazy `loadPackage(["numpy", "pandas"])` (local `.whl`, zero CDN) | **1898 ms** | on-demand only |
| `fork()` namespace isolation (`copy.deepcopy` avg over 20 forks incl. DataFrame) | **0.035 ms** | < 20 ms |
| Infinite loop `while True: pass` watchdog (`500 ms` timeout + `worker.terminate()`) | **501 ms** (`{ timedOut: true }`) | ~timeout |
| Post-terminate transparent reboot + recovery run (`1 + 41`) | **894 ms** (`0.24 ms` exec) | clean recovery |

### Important Pitfall Discovered & Resolved
- Without explicit `stdout` / `stderr` callbacks in `loadPyodide({ indexURL, stdout, stderr })`, Emscripten's `NodeWriter.write` threw `TypeError: The "fd" argument must be of type number. Received undefined` inside `node:worker_threads` during `loadPackage(["numpy", "pandas"])` because `process.stdout.fd` / `process.stderr.fd` can be `undefined` in Node worker threads.
- Passing `stdout: () => {}, stderr: () => {}` to `loadPyodide` (and capturing Python stdout/stderr in Python via `io.StringIO` redirection per execution) eliminated the error completely.

---

## 3. Next.js 15 Web Worker Verification (`next build && next start`)

- Verified with a temporary `/pyodide-probe` page + Web Worker (`new Worker(new URL("./probe.worker.ts", import.meta.url))`) and deleted the temporary probe route afterward.
- `next build` compiled the worker chunk cleanly in **885 ms** with 0 errors and 0 warnings.
- Using `importScripts(new URL("/pyodide/pyodide.js", self.location.origin).toString())` inside the classic Web Worker avoids bundling `node_modules/pyodide` (and its dynamic `node:*` / `ws` imports) into the client bundle, and loads `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json`, and all 5 wheels from same-origin `/pyodide/` (HTTP 200 verified via `next start`).
- `next.config.ts` already includes `NormalModuleReplacementPlugin(/^node:/, ...)` and `resolve.fallback` for Node built-ins; no additional `next.config.ts` changes (nor COOP/COEP headers) are required.
