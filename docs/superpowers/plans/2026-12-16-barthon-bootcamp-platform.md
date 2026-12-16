# Barthon Personal Interactive Python Bootcamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **Barthon**, the Python twin of Barcell (Excel) and Barquery (SQL): a personal, non-commercial, deeply interactive CPython 3.12+ bootcamp & practice lab (Pemula → Professional) with 1:1 feature and concept parity (Tutorial vs Challenge mode with Bari popups + Shadow Text, tier onboarding, branching practice across 38 missions × 4 branches + dynamic seeds, Dojo, Clinic, 3 Bootcamp Labs, Drill, Playbook, Capstone `.py`/`.ipynb`, Mock Exam, Leaderboard, multi-user Supabase sync on a dedicated `bt_*` project, and dedicated GitHub/Vercel deployment).

**Architecture:** Plain-TS + CPython-harness deep modules (`src/lib/python/*` engine, transport seam, grader, simulators; `src/lib/catalog`, `src/lib/progress`, `src/lib/sync`) behind narrow seams (`PythonEngine`, `WorkerTransport`, `LocalStore`, `CloudRepository`, `MissionCatalog`); inert declarative Indonesian content in `src/data/**` (one file per mission/branch, no engine imports); thin React adapters (`src/components/**`, `src/app/**`). Real CPython 3.12+ in the browser and tests via Pyodide WASM + lazy `numpy`/`pandas`.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript strict, Tailwind v4, `pyodide` (CPython 3.12+ WASM + `numpy`/`pandas`), `dexie`, `@supabase/ssr` + `@supabase/supabase-js`, `drizzle-orm`, `zod`, `framer-motion`, `lucide-react`, `next-themes`, `cmdk`, `react-resizable-panels`, `vitest`.

**Spec:** [`PRD.md`](../../../PRD.md), [`design-system/barthon/MASTER.md`](../../../design-system/barthon/MASTER.md), [`GLOSSARY.md`](../../../GLOSSARY.md). **Porting reference (read-only, excluded from build):** `legacy-sql/` = copy of Barquery (`src/`, `supabase/`, `design-system/`, `.agents/`). Port layout, UX patterns, and persistence seams; replace SQL domain with Python domain while applying the 5 architecture deepening candidates.

## Global Constraints

- Brand is **Barthon** everywhere; zero references to Barcell/Barquery/Excel/PGlite/libpg-query/bq_ in `src/`, zero pricing/paywall/billing/B2B/cohort code; mascot stays **Bari**. Indonesian UI copy; Python keywords/stdlib/pandas/function names in English.
- Package/DB names: Dexie DB `barthon_sandbox_v1`; Supabase tables prefixed `bt_` (e.g. `bt_users`); localStorage/IDB keys prefixed `barthon:`.
- Engine is **real CPython 3.12+ via Pyodide** (+ lazy `numpy`/`pandas`); never emulate Python semantics in TS. All execution goes through `PythonEngine` over `WorkerTransport`; grader/tutorial/labs never import `pyodide` directly.
- Bounds: execution timeout `3000 ms`; ≤ `5000` DataFrame rows fetched / `1000` rendered; script ≤ `20000` chars; `.py`/`.ipynb` import ≤ `2 MB` & ≤ `200` cells; `sys.settrace`/loop step cap ≤ `100000`. Host/network/shell primitives (`js`, `pyodide_js`, `micropip`, `subprocess`, `os.system`, `socket`, `urllib`, `http`, `ctypes`, `open` outside `/sandbox`) blocked in CPython harness (`code:"BLOCKED"`).
- Determinism: all randomness via `mulberry32(hashSeed(seed))`; never `Math.random()` in engine/content generation.
- Architecture rules (PRD §10.2): logic in plain TS/Python modules; React providers ≤ 150 LOC and components ≤ ~300 LOC, no component with > 8 `useState`, no logic exported from `.tsx`; persistence through `LocalStore` / `CloudRepository` seams with in-memory adapters used by tests (no Supabase/Provider mocks); each persisted/synced entity defined **once** (zod → type → sanitiser → row mapper); `content ← catalog ← engine/store ← UI` (engine/store receive content by injection and never import `src/data`); grader returns `{code, params}` diagnostics, prose lives in content (`src/data/copy/diagnostics.ts`); one lossless `scanPython()`.
- UI: tokens from `design-system/barthon/tokens.css` (Cobalt-Cyan & Warm Gold, Dual Light/Dark); WCAG 2.2 AA (text ≥ 4.5:1, icons/rings ≥ 3:1); `lucide-react` only (no emoji icons); `tabular-nums` on numerics; every drag has a keyboard/button equivalent; `prefers-reduced-motion` honored; no overlapping layout at 375px / 768px / 1440px; toolbars are a single non-overlapping row that wraps or collapses.
- Every task ends green: `npm run lint` (0 warnings), `npm run typecheck`, `npm test`, and `npm run build` must pass. `legacy-sql/**` is excluded from lint/typecheck/test and deleted in Task 16.
- Git & isolation: work on branch `feat/barthon-platform` inside `/Users/fatkhulbarri/Github/Barthon`; never modify `/Users/fatkhulbarri/Github/Barcell` or `/Users/fatkhulbarri/Github/Barquery`; never commit `.env.local`.

## Review Focus

1. **Style toggle & scanner vs literals:** `applyPythonStyle` (`concise` ↔ `typed`) and `scanPython` must leave `'it\'s def f(x):'`, `f"Rp {x:,.0f}"`, `"""def fake(): pass"""`, `r"\d+"`, and `# def g(a: int):` byte-identical, and never throw on unterminated strings/f-strings/brackets.
2. **Grader false passes & input non-mutation:** Hardcoded output (`result = 4500000`), `== None` / `x == float('nan')`, in-place mutation of caller `list`/`DataFrame` when `mustPreserveInputs: true`, `.iterrows()` on vectorized `pandas` tasks, and $O(n^2)$ nested loops must fail their corresponding D1–D5 gate while `referenceCode` scores ★3.
3. **Hostile / runaway Python:** `while True: pass` and `import js` / `import subprocess` / `open('/etc/passwd')` must return `{ok:false, error.code:"TIMEOUT" | "BLOCKED"}` within ~3.5s and leave `PythonEngine` healthy afterwards.
4. **Hidden seed & fork isolation + `sys.settrace` cleanup:** Grading on `hiddenSeeds` and running `buildExecutionXRay` must never mutate learner sandbox variables, and `sys.settrace(None)` must always execute in `finally` with trace filtered strictly to `<barthon_user>`.
5. **Idempotent merge / multi-user isolation:** Replaying one `client_sync_id` must not double XP or attempts; user A's merge must never read/write user B rows; older cloud draft must be archived (`is_conflict_archive = true`), not overwritten.

---

### Task 1: Scaffold, Branding & UI Chassis

**Files:**
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/tokens.css`, `src/app/page.tsx`, `src/components/providers.tsx`, `src/lib/utils.ts`, `src/lib/audio.ts`, `src/components/motion/MotionPrimitives.tsx`, `src/components/mascot/BariMascot.tsx`, `src/lib/__tests__/utils.test.ts`
- Reference: `legacy-sql/src/app/{layout.tsx,globals.css}`, `legacy-sql/src/components/{providers.tsx,motion/MotionPrimitives.tsx,mascot/BariMascot.tsx}`, `legacy-sql/src/lib/{utils.ts,audio.ts}`

**Interfaces:**
- Produces: `cn(...inputs)`, `formatNumberId(n)`, `formatRupiahId(n)`; `<Providers>` (ThemeProvider + MotionConfig, no store yet); `<BariMascot mood size />` (`idle|waving|thinking|cheering|celebrating|encouraging|streak_fire` with Cobalt-Cyan & Gold Pythonic accent); motion primitives `ScrollProgressBar, ParallaxBackdrop, ScrollJourneyTimeline, SpotlightCard, AnimatedCounter, CelebrationBurst, Reveal`; Tailwind v4 `@theme` consuming `src/app/tokens.css` (copied from `design-system/barthon/tokens.css`).

- [ ] **Step 1:** Write `src/lib/__tests__/utils.test.ts` (`cn` merges conflicting Tailwind classes; `formatNumberId(1234567.5)` → `"1.234.567,5"`; `formatRupiahId(150000)` → `"Rp 150.000"`). Run `npm test` → FAIL.
- [ ] **Step 2:** Implement `src/lib/utils.ts`, `src/lib/audio.ts`, `src/app/tokens.css`, `src/app/globals.css`, `src/components/providers.tsx`, `src/components/motion/MotionPrimitives.tsx`, `src/components/mascot/BariMascot.tsx`, `src/app/layout.tsx` (metadata `Barthon — Personal Interactive Python Bootcamp & Practice Lab`), and placeholder `src/app/page.tsx`. Zero references to Barquery/Barcell/SQL/Excel.
- [ ] **Step 3:** Run `npm run lint && npm run typecheck && npm test && npm run build` → PASS.
- [ ] **Step 4:** Commit `feat(scaffold): barthon chassis, cobalt-gold tokens, mascot, motion primitives`.

### Task 2: `PythonEngine` (Pyodide CPython WASM + Lazy `numpy`/`pandas`), `WorkerTransport` Seam, Lossless `scanPython` & Style Formatter

**Files:**
- Create: `scripts/prepare-pyodide.mjs`, `src/lib/python/types.ts`, `src/lib/python/scanner.ts`, `src/lib/python/style-format.ts`, `src/lib/python/transport.ts`, `src/lib/python/harness.py.ts`, `src/lib/python/engine.worker.ts`, `src/lib/python/node-worker-entry.mjs`, `src/lib/python/engine.ts`, `src/lib/python/index.ts`
- Modify: `package.json` (`prepare:pyodide` / `postinstall`), `next.config.ts` (if spike finds extra settings)
- Test: `src/lib/python/__tests__/scanner-style.test.ts`, `src/lib/python/__tests__/engine.test.ts`, `src/lib/python/__tests__/analyze-guard.test.ts`

**Interfaces:**
- Produces (exported from `src/lib/python/index.ts`):
  - `RunResult = RunOk | RunErr`; `RunOk {ok:true; stdout:string; stderr:string; valueJson:string|null; valueType:string; dataframe?:DataFramePreview; locals:VariableSummary[]; opCount:number; durationMs:number; truncated:boolean}`; `RunErr {ok:false; durationMs:number; error:{code:"TIMEOUT"|"BLOCKED"|"SYNTAX"|"RUNTIME"; type:string; message:string; lineno?:number; colOffset?:number}}`.
  - `DatasetSpec {id:string; title:string; requiresPandas?:boolean; setupCode:string; tables:DatasetTableMeta[]; variables:DatasetVarMeta[]}`; `SeedMutation {id:string; kind:SeedKind; setupCode:string}`.
  - `CodeShape {parseFailed:boolean; hasFunctionDef:boolean; functionNames:string[]; hasClassDef:boolean; hasComprehension:boolean; hasGenerator:boolean; hasDecorator:boolean; hasTryExcept:boolean; hasBareExcept:boolean; hasMutableDefault:boolean; hasEqNone:boolean; hasNanEquality:boolean; hasRangeLen:boolean; shadowedBuiltins:string[]; usesIterrows:boolean; usesPandas:boolean; usesNumpy:boolean; imports:string[]; calls:string[]; maxIfDepth:number; onlyConstants:boolean; constants:(string|number|boolean)[]; lineCount:number}`.
  - `WorkerTransport {call<T>(payload:Record<string,unknown>, timeoutMs?:number):Promise<{timedOut:false; value:T}|{timedOut:true}>; terminate():Promise<void>; dispose():Promise<void>}` with `BrowserWebWorkerTransport` and `NodeWorkerThreadTransport`.
  - `PythonEngine {run(code:string, opts?:RunOptions):Promise<RunResult>; reset(dataset:DatasetSpec, mutation?:SeedMutation):Promise<void>; analyze(code:string):Promise<{allowed:boolean; reason?:string; shape:CodeShape}>; traceXRay(code:string, opts?:{maxSteps?:number}):Promise<XRayResult>; benchmark(setup:string, slowCode:string, fastCode:string, sizes:number[]):Promise<BenchmarkResult>; fork(mutation?:SeedMutation):Promise<PythonEngine>; dispose():Promise<void>}`.
  - `createNodeEngine(): Promise<PythonEngine>`, `createBrowserEngine(): Promise<PythonEngine>`, `getBrowserEngine(): Promise<PythonEngine>`.
  - `scanPython(code:string): PyToken[]`, `applyPythonStyle(code:string, mode:"concise"|"typed", hints?:StyleAnnotationHints): string`, `formatPython(code:string): string`.

- [ ] **Step 1 (Spike → `docs/superpowers/notes/task-2-spike.md`):** Test `pyodide` loading in Node (`vitest` / `node:worker_threads`) and in a Next.js 15 Web Worker (`next build && next start`). Implement `scripts/prepare-pyodide.mjs` to copy runtime files to `public/pyodide/` and verify offline/cached loading of `numpy` + `pandas`. Verify `fork()` completes in `< 20ms` and `worker.terminate()` recovers cleanly after `while True: pass`.
- [ ] **Step 2:** Write failing tests (`scanner-style.test.ts`, `engine.test.ts`, `analyze-guard.test.ts`) covering Review Focus #1 & #3, plus `pandas` DataFrame execution, `fork()` isolation, and CPython `ast.parse()` `CodeShape` extraction. Run → FAIL.
- [ ] **Step 3:** Implement `types.ts`, `scanner.ts`, `style-format.ts`, `transport.ts`, `harness.py.ts`, `engine.worker.ts`, `node-worker-entry.mjs`, `engine.ts`, `index.ts`.
- [ ] **Step 4:** Run `npx vitest run src/lib/python` + `npm run lint && npm run typecheck && npm run build` → PASS.
- [ ] **Step 5:** Commit `feat(python): PythonEngine on Pyodide, WorkerTransport seam, CPython harness, scanner & style formatter`.

### Task 3: Execution X-Ray (`sys.settrace`), Lineage, Heap Snapshot & `F4` Pythonic Cycler

**Files:**
- Create: `src/lib/python/xray.ts`, `src/lib/python/lineage.ts`, `src/lib/python/heap-graph.ts`, `src/lib/python/f4-cycler.ts`, `src/lib/python/structure-preview.ts`, `src/lib/python/__tests__/xray-lineage-f4.test.ts`

**Interfaces:**
- Consumes: `PythonEngine`, `scanPython`, `DatasetSpec` from Task 2.
- Produces:
  - `buildExecutionXRay(engine:PythonEngine, code:string, opts?:{maxSteps?:number}): Promise<XRayResult>` (`XRayStep {stepIndex, line, codeLine, event, scopeName, locals, changedKeys, dataframePreview?, stdoutDelta, explanationKey}`).
  - `extractLineage(engine:PythonEngine, code:string, dataset:DatasetSpec): Promise<LineageLink[]>` (slots `1..6`, `lineageOverflow`).
  - `captureHeapGraph(engine:PythonEngine, code:string): Promise<HeapGraphSnapshot>` (frames + heap objects by `id()` showing aliasing vs `copy()`/`deepcopy()`).
  - `cycleF4(code:string, cursor:number): {code:string; cursor:number; changed:"collection"|"null_check"|"merge_how"|"sort_dir"} | null`.
  - `previewStructureState(changed, snippet)` for Studio's live visual panel.

- [ ] **Step 1:** Write failing tests covering X-Ray steps on loops/functions/DataFrames (and `finally: sys.settrace(None)` cleanup + `STEP_LIMIT` on infinite loops), lineage slots `1..6` + overflow, heap aliasing detection (`a = [1,2]; b = a; c = a.copy()`), and `cycleF4` (including cursor inside string/comment → `null`). Run → FAIL.
- [ ] **Step 2:** Implement modules cleanly.
- [ ] **Step 3:** Verify `npx vitest run src/lib/python` + full gates green. **Step 4:** Commit `feat(python): execution x-ray, lineage, heap graph, f4 pythonic cycler`.

### Task 4: Seeded Mutator, Split 5-Dimension Grader (`D1`–`D5`) & Sensei Anti-Spoiler

**Files:**
- Create: `src/lib/python/seeded-mutation.ts`, `src/lib/python/grader.ts`, `src/lib/python/grader/{d1-equivalence,d2-structure,d3-invariance,d4-pythonic,d5-complexity}.ts`, `src/lib/python/sensei.ts`, `src/lib/python/__tests__/{grader,sensei}.test.ts`

**Interfaces:**
- Consumes: Task 2/3 (`PythonEngine`, `DatasetSpec`, `SeedMutation`, `CodeShape`).
- Produces:
  - `mulberry32`, `hashSeed`, `buildSeedMutations(dataset, kinds, seed)`.
  - `GradingSpec`, `Diagnostic {code, severity, params}`, `GradeReport {stars:0|1|2|3; dims:Record<"D1"|"D2"|"D3"|"D4"|"D5", DimensionResult>; diagnostics:Diagnostic[]; efficiencyScore:number}`.
  - `gradeSubmission(spec, code, ctx): Promise<GradeReport>` (using `fork()` — zero mutation to learner sandbox; `hintStage === 3` caps at `★2`).
  - `socraticHint`, `extractPythonCandidates`, `validateAntiSpoiler`.

- [ ] **Step 1:** Write failing tests for all Review Focus #2 & #4 items (hardcode fails D1/D2, `== None` fails D4, input mutation fails D3, `.iterrows()` / $O(n^2)$ fails D5, `hintStage:3` caps ★2, anti-spoiler blocks leaked D1-passing code blocks, Stage 3 uses `❬placeholder❭`). Run → FAIL.
- [ ] **Step 2:** Implement `seeded-mutation.ts`, each dimension in `grader/d1..d5.ts` (< 250 LOC each), `grader.ts`, and `sensei.ts`.
- [ ] **Step 3:** Full gates green. **Step 4:** Commit `feat(python): seeded mutation, 5-dim grader, sensei anti-spoiler`.

### Task 5: Lab Simulators, `.py`/`.ipynb` Pipeline, FSRS-Lite & Skill Radar

**Files:**
- Create: `src/lib/python/analytics-lab.ts`, `src/lib/python/etl-lab.ts`, `src/lib/python/engine-lab.ts`, `src/lib/python/notebook-bundle.ts`, `src/lib/progress/fsrs-lite.ts`, `src/lib/progress/skill-radar.ts`, `src/lib/python/__tests__/labs-and-notebook.test.ts`, `src/lib/progress/__tests__/pedagogy.test.ts`

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces:
  - `buildAnalyticsPython(cfg)` + `runAnalytics(engine, cfg)`.
  - `buildEtlPython(sourceVar, steps)` + `runEtlPipeline(engine, ..., {upToStep})` + `simulateMonth2Refresh(...)`.
  - `runHeapLab`, `runStepDebugger`, `runComplexityComparison`, `buildSensitivityGrid` in `engine-lab.ts`.
  - `exportPythonScript(project)`, `exportJupyterNotebook(project)` (valid nbformat v4 JSON), `importPythonOrNotebook(rawText, filename)` (`≤ 2 MB`, `≤ 200` cells, sandbox-checked).
  - `scheduleFsrsReview`, `computeSkillRadar` (`corePython|dataCleaning|pandasAnalytics|architecturePerformance|speedShortcuts|automationEtl`), `xpForLevel(n) = Math.round(100 * n ** 1.5)`, titles `Script Rookie..Barthon Architect`.

- [ ] **Step 1:** Write failing tests covering DataFrame Analytics (`pct_of_total` sums to 100, `pivot_table` columns), ETL steps time-travel + Month-2 refresh, Heap & Big-O labs, `.py` + `.ipynb` export/import round-trip & size/security bounds, FSRS intervals, Radar monotonicity, and `xpForLevel(4) === 800`. Run → FAIL.
- [ ] **Step 2:** Implement all modules cleanly. **Step 3:** Full gates green. **Step 4:** Commit `feat(python): lab simulators, .py/.ipynb pipeline, fsrs-lite, skill radar`.

### Task 6a: Content Foundation, `MissionCatalog`, 10 Indonesian Datasets & Tier 0 (5 Missions × 4 Branches + Dynamic)

**Files:**
- Create: `src/data/types.ts`, `src/lib/catalog/{types,mission-catalog,index}.ts`, `src/data/datasets/*.ts` (`warung-kas`, `kafe-pos`, `toko-retail`, `marketplace-bank`, `hr-payroll`, `gudang-stok`, `kpr-finance`, `org-hierarchy`, `json-events`, `branch-sales`), `src/data/copy/{diagnostics,ui,t0}.ts`, `src/data/missions/t0/{01..05}-*.ts` + branch files, `src/data/missions/index.ts`, `src/data/index.ts`, `src/data/__tests__/curriculum-integrity.test.ts`

**Interfaces:**
- Produces: `createCatalog(content)` (`src/lib/catalog` never imports `src/data`); `MissionCatalog` (`listTiers`, `listMissions`, `get`, `variants`, `dynamic`, `deepLesson`, `dataset`, plus future auxiliary methods); `content` in `src/data/index.ts`.
- Missions: Tier 0 (`0.1`–`0.4` + Boss `0.5`), each with `DeepLessonSpec`, ≥ 1 hidden seed, ≥ 4 static branches (`Dasar`, `Variasi`, `Kompleks`, `Mastery`), and deterministic `dynamic(seed)`.

- [ ] **Step 1:** Write generic `curriculum-integrity.test.ts` testing every mission & branch in `content` (★3 `referenceCode`, hardcode fails, `skillWeights` sum = 1.0, copy ids resolve, `DeepLessonSpec` populated, deterministic `dynamic(seed)`, zero prose in `src/lib/**`). Run → FAIL.
- [ ] **Step 2:** Implement `types.ts`, `mission-catalog.ts`, 10 datasets, diagnostic/UI copy, and Tier 0 missions (`0.1`–`0.5` × 4 branches).
- [ ] **Step 3:** `npx vitest run src/data src/lib/catalog` + full gates green. **Step 4:** Commit `feat(content): catalog foundation, 10 datasets, and tier 0 missions`.

### Task 6b: Content — Tier 1 Data Structures & Muscle Memory (7 Missions × 4 Branches = 28 Curated Tasks + Dynamic)

**Files:** `src/data/missions/t1/{11..17}-*.ts` (+ companion branch files < 400 LOC), `src/data/copy/t1.ts`, `src/data/__tests__/curriculum-traps-t1.test.ts`, update `src/data/missions/index.ts`.
- [ ] **Step 1:** Author Tier 1 missions (`1.1`–`1.6` + Boss `1.7` per PRD §3.1) and trap tests (`0.1+0.2` float trap, `== None`, mutable default arg). Verify `curriculum-integrity.test.ts` passes ★3 on all 12 missions / 48 branches.
- [ ] **Step 2:** Full gates green. **Step 3:** Commit `feat(content): tier 1 data structures missions and 28 curated branches`.

### Task 7a: Content — Tier 2 Pythonic Idioms, Text Cleaning, Dates & CSV/JSON (7 Missions × 4 Branches = 28 Curated Tasks + Dynamic)

**Files:** `src/data/missions/t2/{21..27}-*.ts` (+ companion branch files), `src/data/copy/t2.ts`, `src/data/__tests__/curriculum-traps-t2.test.ts`, update `src/data/missions/index.ts`.
- [ ] **Step 1:** Author Tier 2 missions (`2.1`–`2.6` + Boss `2.7` per PRD §3.2) and trap tests (fan-out join, bare `except:`, `range(len())`, dirty text). Verify integrity suite green across 19 missions / 76 branches.
- [ ] **Step 2:** Full gates green. **Step 3:** Commit `feat(content): tier 2 idioms/text/date missions and 28 curated branches`.

### Task 7b: Content — Tier 3 Data Analytics & Executive Reporting with `pandas` (6 Missions × 4 Branches = 24 Curated Tasks + Dynamic)

**Files:** `src/data/missions/t3/{31..36}-*.ts` (+ companion branch files), `src/data/copy/t3.ts`, `src/data/__tests__/curriculum-traps-t3.test.ts`, update `src/data/missions/index.ts`.
- [ ] **Step 1:** Author Tier 3 missions (`3.1`–`3.5` + Boss `3.6` per PRD §3.3) using `pandas` datasets and trap tests (fan-out `merge`, `.iterrows()`, `NaN` equality/grouping). Verify integrity suite green across 25 missions / 100 branches.
- [ ] **Step 2:** Full gates green. **Step 3:** Commit `feat(content): tier 3 pandas analytics missions and 24 curated branches`.

### Task 8a: Content — Tier 4 Modern Python, Functional Pipelines & ETL (6 Missions × 4 Branches = 24 Curated Tasks + Dynamic)

**Files:** `src/data/missions/t4/{41..46}-*.ts` (+ companion branch files), `src/data/copy/t4.ts`, `src/data/__tests__/curriculum-traps-t4.test.ts`, update `src/data/missions/index.ts`.
- [ ] **Step 1:** Author Tier 4 missions (`4.1`–`4.5` + Boss `4.6` per PRD §3.4: generators/`itertools`, `functools`, `@dataclass`, `melt`/`json_normalize`, recursion with cycle guard, Boss 4 POS ETL) + trap tests. Verify integrity suite green across 31 missions / 124 branches.
- [ ] **Step 2:** Full gates green. **Step 3:** Commit `feat(content): tier 4 modern python and etl missions`.

### Task 8b: Content — Tier 5 Professional Engineering: Architecture, Finance, Memory & Performance (7 Missions × 4 Branches = 28 Curated Tasks + Dynamic)

**Files:** `src/data/missions/t5/{51..57}-*.ts` (+ companion branch files), `src/data/copy/t5.ts`, `src/data/__tests__/curriculum-traps-t5.test.ts`, update `src/data/missions/index.ts`.
- [ ] **Step 1:** Author Tier 5 missions (`5.1`–`5.6` + Boss `5.7` per PRD §3.5: OOP/`Protocol`, `Decimal` KPR/NPV/IRR, `numpy` What-If 2D matrix, Heap aliasing & copy, $O(n^2) \to O(n)$ & vectorization, defensive contracts, Boss 5) + trap tests. Verify integrity suite green across **all 38 missions × 4 curated branches = 152 verified ★3 tasks + dynamic**.
- [ ] **Step 2:** Full gates green. **Step 3:** Commit `feat(content): tier 5 professional missions and 28 curated branches`.

### Task 9a: Auxiliary Practice Content — Clinic (14), Dojo (6), Placement (8), Drill (60), Career Labs (4 × 3 = 12)

**Files:** `src/data/clinic/*.ts`, `src/data/dojo/*.ts`, `src/data/placement.ts`, `src/data/drill/{t0-t1,t2-t3,t4-t5}.ts`, `src/data/career-labs.ts`, update `src/lib/catalog/mission-catalog.ts` and `src/data/index.ts`, extend `src/data/__tests__/curriculum-integrity.test.ts`.
- [ ] **Step 1:** Add integrity assertions: `clinicCases().length >= 14` (`brokenCode` fails, `fixedCode` scores ≥ ★2); `dojoArenas().length >= 6` (Win & macOS keymaps); `placementQuestions().length === 8`; `drillCards().length >= 60` (every `conceptKey` resolves); `careerLabs().length === 4` with 3 graded challenges each (12 total). Run → FAIL.
- [ ] **Step 2:** Author modular content files. **Step 3:** Full gates green. **Step 4:** Commit `feat(content): clinic (14), dojo (6), placement (8), drill (60), career labs (12)`.

### Task 9b: Auxiliary Reference & Project Content — Playbook (90 Runnable Entries), Bootcamp Labs (19), Capstones (4)

**Files:** `src/data/playbook/*.ts` (9 modular category files + `playbook-theory.ts`, ≥ 90 runnable entries across core Python, stdlib, `pandas`, `numpy`), `src/data/labs/{analytics,etl,engine}.ts` (6 Analytics, 4 ETL w/ Month-2 refresh data, 9 Engine labs), `src/data/capstones/*.ts` (4 end-to-end Capstones exportable as `.py` & `.ipynb`), update `src/lib/catalog/mission-catalog.ts`, `src/data/index.ts`, extend `curriculum-integrity.test.ts`.
- [ ] **Step 1:** Extend integrity test: `playbook().length >= 90` and every Playbook example runs cleanly in Pyodide; `labs("analytics").length >= 6`, `labs("etl").length >= 4`, `labs("engine").length >= 9`; `capstones().length >= 4` and every Capstone reference passes grading. Run → FAIL.
- [ ] **Step 2:** Author content. **Step 3:** Full gates green. **Step 4:** Commit `feat(content): playbook (90+ runnable), 19 bootcamp labs, 4 capstones`.

### Task 10: Entities, Storage, Progress, Cloud Sync, `bt_*` Supabase Migrations & API Routes

**Files:** `src/lib/entities/*.ts`, `src/lib/storage/{local-store,dexie-local-store,memory-local-store,index}.ts`, `src/lib/progress/{progress,ProgressProvider,index}.ts` (`ProgressProvider.tsx` ≤ 150 LOC), `src/lib/sync/{merge-logic,cloud-repository,supabase-cloud-repository,memory-cloud-repository,index}.ts`, `src/lib/supabase/{client,server,middleware,env}.ts`, `src/middleware.ts`, `src/lib/leaderboard/ranking.ts`, `src/db/schema.ts`, `supabase/migrations/{0001_barthon_schema,0002_barthon_grants_rls,0003_barthon_leaderboard,0004_barthon_auth_bootstrap}.sql`, `src/app/api/{sync/merge,leaderboard,coach/hint}/route.ts`, `src/app/auth/{callback,confirm}/route.ts`.
- **Tests:** `src/lib/progress/__tests__/progress.test.ts`, `src/lib/sync/__tests__/merge-logic.test.ts`, `sync-service.test.ts`, `src/lib/leaderboard/__tests__/ranking.test.ts`, `src/app/api/__tests__/hint-route.test.ts`, `src/db/__tests__/migrations.test.ts`.

- [ ] **Step 1:** Write failing tests (progress reducer idempotency by `localAttemptId`, XP/streak/radar, merge Review Focus #5, multi-user isolation via `MemoryCloudRepository`, leaderboard opt-in only, hint anti-spoiler route, SQL migration parser asserting idempotency + RLS on every `bt_*` table). Run → FAIL.
- [ ] **Step 2:** Implement entities once (zod → type → sanitiser → mapper), storage, progress, sync, Supabase helpers, migrations, and API routes.
- [ ] **Step 3:** Full gates green. **Step 4:** Commit `feat(platform): entities, local store, progress, bt_* supabase sync, api routes`.

### Task 11: Studio Core — `PythonSession`, `PythonEditor`, `OutputInspector`, `DatasetExplorer`, X-Ray & SVG Lineage

**Files:** `src/lib/studio/python-session.ts`, `src/components/studio/{PythonEditor,PythonHighlightOverlay,OutputInspector,DataFrameGrid,VariablesWatch,DatasetExplorer,ErrorAnatomy,ExecutionXRayDrawer,SvgDataFlowOverlay,StructurePreviewLive,StudioToolbar,MobileSnippetDeck,usePythonSession}.tsx` (every `.tsx` ≤ 300 LOC!), `src/lib/studio/__tests__/python-session.test.ts`.

- [ ] **Step 1:** Write failing reducer/controller tests using `createNodeEngine()` (edit→undo→redo 100-step cap, run success/error/timeout recovery, `applyPythonStyle` preserves literals, `cycleF4`, `traceXRay`, `gradeSubmission`, `hint` monotonic cap, `reset`). Run → FAIL.
- [ ] **Step 2:** Implement `python-session.ts` and Studio UI adapters (`DataFrameGrid` `role="grid"` virtualized > 200 rows; `PythonEditor` 4-space Tab/Shift-Tab/auto-indent/autocomplete; `SvgDataFlowOverlay` 6 colorblind-safe slots; `MobileSnippetDeck` ≥ 44×44px).
- [ ] **Step 3:** Full gates + `npm run build` green. **Step 4:** Commit `feat(studio): PythonSession, editor, output inspector, x-ray, svg lineage`.

### Task 12: Studio Pedagogy UI — Tutorial/Challenge, Bari Popups, Shadow Text, Deep Lesson Panel, Branching Flow & `/learn`

**Files:** `src/lib/studio/tutorial-plan.ts`, `src/components/studio/{TutorialPopup,ShadowTextLayer,DeepConceptPanel,PostCompletionBariModal,StepChecklist,PythonStudio}.tsx`, `src/components/mascot/TierOnboardingModal.tsx`, `src/app/learn/[tier]/[missionSlug]/page.tsx`, `src/app/learn/page.tsx`, `src/lib/studio/__tests__/tutorial-plan.test.ts`.

- [ ] **Step 1:** Failing tests for `computeShadowOverlay`, `maskForChallenge`, and `buildTutorialPlan`. Run → FAIL.
- [ ] **Step 2:** Implement pure tutorial planner + UI adapters (all `.tsx` ≤ 300 LOC).
- [ ] **Step 3:** Full gates + build green. **Step 4:** Commit `feat(learn): tutorial/challenge studio, shadow text, bari popups, branching flow`.

### Task 13: Global Chrome & Hub Pages — Landing, Dashboard, Tracks, Placement, Settings & Cloud Account

**Files:** `src/components/layout/{AppNavbar,CommandPalette,LiveKeystrokeHud}.tsx`, `src/components/home/{HomeExperience,HeroMiniPython,PythonMorphExplorer}.tsx`, `src/components/charts/{SkillRadarChart,ActivityHeatmap}.tsx`, `src/components/auth/{CloudAuthSection,CloudAccountModal}.tsx`, `src/app/{page,dashboard/page,tracks/page,placement/page,settings/page}.tsx`, update `src/app/layout.tsx`.

- [ ] **Step 1:** Implement global navbar (`xl` responsive overflow), command palette (`Cmd/Ctrl+K`), Landing (`HeroMiniPython` instant preview + Pyodide warm-up + Morph Explorer + `ScrollJourneyTimeline`), Dashboard (6-Axis Skill Radar + table toggle + 12-week Heatmap), Tracks (Tier 0–5 + 4 Career Labs), Placement (8 adaptive live-editor questions), Settings (style mode, keymap, theme, audio, reduced motion, leaderboard opt-in, JSON export/import, Supabase Cloud Auth).
- [ ] **Step 2:** Full gates + `npm run build` green. **Step 3:** Commit `feat(pages): landing, dashboard, tracks, placement, settings, cloud auth`.

### Task 14: Practice Pages — Dojo, Broken Python Clinic, Daily Drill, Playbook, Capstone (`.py`/`.ipynb`), Mock Exam & Leaderboard

**Files:** `src/lib/dojo/{scoring,keymap}.ts`, `src/lib/exam/exam-session.ts`, `src/app/{dojo,clinic,clinic/[missionSlug],drill,playbook,playbook/[fn],capstone,capstone/[slug],exam,leaderboard}/page.tsx`, `src/components/{dojo,clinic,drill,playbook,capstone,exam,leaderboard}/*`, tests `src/lib/dojo/__tests__/scoring.test.ts`, `src/lib/exam/__tests__/exam-session.test.ts`.

- [ ] **Step 1:** Failing tests for `dojo/scoring` and `exam-session` (deterministic per seed, Sensei locked). Run → FAIL.
- [ ] **Step 2:** Implement all practice routes & thin `.tsx` adapters (Playbook live sandbox on every entry; Capstone `.py` & `.ipynb` import/export; Mock Exam readiness report; Leaderboard opt-in).
- [ ] **Step 3:** Full gates + `npm run build` green. **Step 4:** Commit `feat(practice): dojo, clinic, drill, playbook, capstone, mock exam, leaderboard`.

### Task 15: Bootcamp Labs — DataFrame Analytics Lab, Visual Python ETL Lab & Engine Lab

**Files:** `src/app/labs/page.tsx`, `src/app/labs/{analytics,etl,engine}/page.tsx`, `src/components/labs/*` (every `.tsx` ≤ 300 LOC, keyboard buttons alongside drag, accessible table alternatives for charts and 2D sensitivity heatmap).

- [ ] **Step 1:** Implement Analytics Lab (`Field-Zone` + `pandas` preview + chart), ETL Lab (`Applied Steps` + time-travel + Month-2 Refresh), and Engine Lab (Memory Heap `id()` visualizer, `sys.settrace` Step-Debugger, Big-O Benchmark & 2D Financial Sensitivity Heatmap); record 25 XP per lab via `ProgressProvider`.
- [ ] **Step 2:** Full gates + `npm run build` green. **Step 3:** Commit `feat(labs): dataframe analytics, visual python etl, and engine labs`.

### Task 16: Hardening, Legacy Reference Removal, Responsive Browser Verification & Final Whole-Branch Review

**Files:** Delete `legacy-sql/`, remove `legacy-sql` exclusions, add `src/app/__tests__/routes-smoke.test.ts`, create `README.md` & `docs/HANDOFF.md`.

- [ ] **Step 1:** Delete `legacy-sql/`; run `grep -ri "barcell\|barquery\|pglite\|libpg-query\|hyperformula\|bq_" src design-system supabase` and ensure **0 matches** in `src/`, `design-system/`, `supabase/`.
- [ ] **Step 2:** Add `routes-smoke.test.ts` verifying every route exports cleanly. Run `npm run lint && npm run typecheck && npm test && npm run build` → PASS.
- [ ] **Step 3:** Start `npm run dev`; verify via `browser` subagent (`Model: "flash"`) at `1440×900`, `768×1024`, `375×812` in Light and Dark across `/`, `/dashboard`, `/tracks`, `/learn/0/...`, `/learn/3/...`, `/dojo`, `/clinic`, `/labs/*`, `/playbook`, `/capstone`, `/exam`, `/settings` (live Pyodide execution, Tutorial Shadow Text → ★3, `.ipynb`/`.py` export, zero overlap). Fix any defect via RED→GREEN TDD.
- [ ] **Step 4:** Run Final Whole-Branch Review (`references/final-review.md`), fix any Critical/Important findings via RED→GREEN TDD, clean `.superpowers/sdd/`, and merge `feat/barthon-platform` into `main`. Commit `chore: remove legacy reference, docs, final audit`.

### Task 17: Separate GitHub Repository (`FatkhulB/Barthon`), Dedicated Supabase Project (`bt_*`) & Dedicated Vercel Project (`barthon`)

- [ ] **Step 1 (GitHub):** Create/push `main` to a brand-new separate GitHub repository `https://github.com/FatkhulB/Barthon.git` (never touch `FatkhulB/BARCELL` or `FatkhulB/SQL`).
- [ ] **Step 2 (Supabase):** Connect to a brand-new separate Supabase project for Barthon (if `supabase_mcp` requires user sign-in, show `<plugin-card catalog-id="supabase"></plugin-card>` and pause for sign-in — never reuse Barquery's `sdidlzcrvmglhmisphid` unless explicitly instructed), run `supabase/migrations/0001..0004_barthon_*.sql`, verify `bt_*` tables & RLS policies, and configure `.env.local`.
- [ ] **Step 3 (Vercel):** Create a dedicated Vercel project `barthon`, configure Supabase env vars pointing to the new Barthon Supabase project, deploy production, and verify HTTP 200 + live Pyodide execution on the deployed URL.
