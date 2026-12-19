# Barthon — Engineering Handoff

## Architecture Overview

- **Engine Layer (`src/lib/python/`):** `PythonEngine` + `WorkerTransport` (Browser Web Worker & Node `worker_threads`), lossless `scanPython`, `style-format.ts`, `xray.ts` (`sys.settrace`), `lineage.ts`, `heap-graph.ts`, `f4-cycler.ts`, `seeded-mutation.ts`, 5-dimension grader (`D1`–`D5`), Sensei anti-spoiler ladder, Analytics/ETL/Engine lab simulators, and `.py`/`.ipynb` notebook round-trip (`notebook-bundle.ts`).
- **Catalog & Content (`src/lib/catalog/`, `src/data/`):** `createCatalog(content)` strictly decouples `src/lib/**` from `src/data/**`. Zero prose strings reside in `src/lib/**`.
- **Platform Layer (`src/lib/entities/`, `src/lib/storage/`, `src/lib/progress/`, `src/lib/sync/`, `src/lib/supabase/`, `src/lib/leaderboard/`):** Zod-validated entities, Dexie `barthon_sandbox_v1` local store (`localStorage` prefix `barthon:`), idempotent `ProgressProvider`, timestamp-safe sync merge, and `bt_*` Supabase RLS migrations.
- **UI Layer (`src/components/`, `src/app/`):** Dual-theme Cobalt-Cyan & Warm Gold tokens (`src/app/tokens.css`), `lucide-react` icons only, WCAG 2.2 AA contrast and accessible table toggles for charts/heatmaps, and every `.tsx` file kept `<= 300` LOC (`ProgressProvider.tsx <= 150` LOC).

## Strict Isolation Guarantees

- Separate local workspace: `/Users/fatkhulbarri/Github/Barthon`
- Separate Dexie DB: `barthon_sandbox_v1`
- Separate `localStorage` prefix: `barthon:`
- Separate Supabase tables & RPCs: `bt_*` with `(select auth.uid()) = user_id` RLS
- Separate GitHub repo, Supabase project, and Vercel project (`barthon`). Never share state with Barcell or Barquery.
