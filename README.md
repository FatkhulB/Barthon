# Barthon

Personal Interactive Python Bootcamp & Practice Lab (**Bar**ri + Py**thon**).

Built with **Next.js 15**, **React 19**, **Tailwind CSS v4**, and **CPython 3.13 via Pyodide WASM** (with lazy `numpy` and `pandas`) running 100% locally in a Web Worker. Optional cloud sync and opt-in leaderboard use a dedicated Supabase project (`bt_*` tables with Row-Level Security).

## Highlights

- **Python Studio (`/learn`):** 38 missions × 4 curated branches (`Dasar`, `Variasi`, `Kompleks`, `Mastery`) = 152 verified ★3 tasks plus deterministic `dynamic(seed)` variants, Shadow Text, Deep Lesson Panel, Execution X-Ray (`sys.settrace`), SVG data-flow lineage (6 colorblind-safe slots), `F4` Pythonic cycler, and split 5-dimension grader (`D1`–`D5`).
- **Practice Modes:** Shortcut Dojo (`/dojo`, 6 arenas, Win/macOS keymaps), Broken Python Clinic (`/clinic`, 14 debugging cases), Daily Drill (`/drill`, 60 FSRS-Lite cards), Placement Test (`/placement`, 8 adaptive live-editor questions), Mock Exam (`/exam`, Sensei locked), and Opt-in Leaderboard (`/leaderboard`).
- **Playbook (`/playbook`):** 91 runnable Python, stdlib, `pandas`, and `NumPy` references.
- **Capstones (`/capstone`):** 4 end-to-end projects with `.py` and `.ipynb` (nbformat v4) export/import round-trip.
- **Bootcamp Labs (`/labs`):** 19 interactive labs — 6 Analytics (`pandas` Field-Zone), 4 ETL (Applied Steps + time-travel + Month-2 Refresh), and 9 Engine (Memory Heap `id()` aliasing, `sys.settrace` Step-Debugger, Big-O Benchmark, 2D Sensitivity Heatmap).

## Local Development

```bash
npm install
npm run dev
```

Pyodide assets are staged in `public/pyodide/` via `scripts/prepare-pyodide.mjs`.

## Quality Gates

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Optional Cloud Sync (Supabase)

Barthon works 100% offline/local-first using Dexie (`barthon_sandbox_v1`). To enable optional Magic Link sync and the opt-in leaderboard, set `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-barthon-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-publishable-key>
```

Apply `supabase/migrations/0001_barthon_schema.sql` through `0004_barthon_auth_bootstrap.sql` to a dedicated Barthon Supabase project.
