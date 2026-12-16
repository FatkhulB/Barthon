---
name: barthon-architecture
description: >-
  Use when scaffolding Barthon Next.js routes, editing the personal Supabase `bt_*` schema or RLS policies,
  wiring IndexedDB local-first persistence, the LocalStore / CloudRepository seams, idempotent Guest-to-Cloud
  merge, multi-user isolation, or enforcing Python sandbox/.py/.ipynb execution bounds.
---

# Barthon Platform Architecture

Spec: [`PRD.md §10–§12`](../../../PRD.md). Vocabulary: [`GLOSSARY.md`](../../../GLOSSARY.md).

## Core Principle
Personal, non-commercial, multi-user-progress Python bootcamp. Every Tier/Lab is unlocked. App works 100% offline (Pyodide CPython WASM + IndexedDB `barthon_sandbox_v1`) before Supabase is configured.

## Invariants (Deepening Rules from Barquery Architecture Review)
1. **Logic in plain TS/Python; React adapters ≤ 150 lines (provider) / ≤ 300 lines (components);** never export logic from `.tsx`; no component with > 8 `useState`.
2. **One `PythonEngine` + `WorkerTransport` seam:** `BrowserWebWorkerTransport` and `NodeWorkerThreadTransport` implement the 3-method transport seam; RPC, watchdog `terminate()`, dataset replay, and `fork()` pooling stay in one `PythonEngine` module.
3. **Security guard & AST analysis live in the CPython harness:** `ast.parse()` and restricted `__builtins__`/import hook enforce sandbox safety and extract `CodeShape`; TS `scanPython()` stays strictly a lossless UI lexer.
4. **One non-rewriting `sys.settrace` tracer** powers Execution X-Ray, Heap Mutability Graph, and Step-Debugger Watch.
5. **Persistence seams:** `LocalStore` (`DexieLocalStore` + `MemoryLocalStore`) and `CloudRepository` (`SupabaseCloudRepository` + `MemoryCloudRepository`). Tests use in-memory adapters — never mock Supabase or Providers.
6. **One definition per synced entity:** zod schema → inferred type → sanitiser → row mapper. Never write a second sanitiser/mapper.
7. **Idempotent merge & Multi-user isolation:** same `client_sync_id` → identical summary, no double XP/attempts; every `bt_*` table has RLS `(select auth.uid()) = user_id`; leaderboard shows `leaderboard_opt_in` accounts only.
8. **Dependency direction:** `content ← catalog ← engine/store ← UI`. Engine/store receive content by injection; they never import `src/data` directly.
9. **Bounds:** timeout `3000 ms`, `≤ 5000` DataFrame rows fetched (`1000` rendered), script `≤ 20000` chars, `.py`/`.ipynb` import `≤ 2 MB` & `≤ 200` cells, trace/loop cap `≤ 100000` steps.
10. **Strict isolation from Barcell & Barquery:** Tables prefixed `bt_`; separate GitHub (`FatkhulB/Barthon`), separate Supabase, separate Vercel (`barthon`).
