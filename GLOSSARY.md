# GLOSSARY — Barthon domain language

Use these terms exactly in code, content, and docs. (Architecture vocabulary: **module, interface, depth, deep, shallow, seam, adapter, leverage, locality** — see `codebase-design`.)

| Term | Meaning |
|---|---|
| **Tier** | Level 0–5 of the curriculum (0 = nol mutlak, 5 = professional). |
| **Mission** | One graded exercise (a `MissionSpec`) inside a Tier; has a `DeepLessonSpec` and `GradingSpec`. |
| **Branch** | A variant of a Mission (Dasar → Variasi → Kompleks → Mastery → Dinamis seeded). |
| **Boss** | The final Mission of a Tier; `2×` XP. |
| **Dataset** | A named schema + sample records (Indonesian business data) loaded into the Python sandbox as `list[dict]`, CSV string, and `pandas.DataFrame`. |
| **Seed (hidden)** | A deterministic mutation of a Dataset (extra rows, `None`/`NaN`, duplicate keys, dirty text, empty input, extreme outliers) used by the Grader. |
| **Sandbox** | The per-session in-browser CPython 3.12+ (Pyodide) runtime with isolated `/sandbox` VFS and restricted built-ins/imports. |
| **PythonEngine** | The single coordinator module behind `WorkerTransport` (`run`, `reset`, `analyze`, `traceXRay`, `benchmark`, `fork`, `dispose`). |
| **PythonSession** | The reducer module behind the Studio: edit, run, undo, redo, format/style toggle, grade, hint. |
| **Studio** | The split-screen guided Mission workspace (`/learn/...`). |
| **Tutorial mode / Challenge mode** | Tutorial = Bari popup + Shadow Text + Dataset Explorer highlight; Challenge = no help, spoilers masked. |
| **Shadow Text** | Ghost rendering of the expected Python solution inside the editor (Tutorial only). |
| **Style Mode** | Toggle between `concise` and `typed` (PEP-484 function parameter & return annotations) without mutating literals or comments. |
| **Bari** | The mascot (7 moods, Python Cobalt-Cyan & Gold accent). |
| **Sensei** | The Socratic hint coach (3-stage ladder, anti-spoiler validated via D1 in a `fork()`). |
| **Execution X-Ray** | Stepper over real CPython `sys.settrace` execution frames showing line, scope, changed locals, DataFrame preview, and stdout delta. |
| **Lineage / Data-Flow Connector** | SVG link from dataset/variable/column → transformation line → output/column (max 6 slots, color + dash + `[1..6]` badge). |
| **Heap Snapshot** | Runtime `id()` object-identity graph showing variable bindings, aliasing, shallow vs deep copy, and mutability. |
| **Grader** | Layer-1 deterministic 5-dimension evaluator (D1–D5) returning `{code, params}` diagnostics. |
| **Star (★1–★3)** | Mastery rubric; max-star per mission is permanent. |
| **Dojo** | Keyboard & Pythonic idiom arcade (snippet typing + editor shortcuts), timed, with combo. |
| **Clinic** | Broken Python debugging cases (Error Anatomy + silent-bug forensics + root-cause quiz). |
| **Lab** | Deep simulator: Analytics (`pandas` DataFrame/Pivot), ETL (Visual Python steps → chained functions + Month-2 Refresh), Engine (Heap Mutability · `sys.settrace` Step-Debugger · Big-O Benchmark & What-If Sensitivity). |
| **Drill** | 2-minute FSRS-lite review deck. |
| **Playbook** | Interactive dictionary of 90+ Python/`pandas` functions & idioms with live runnable sandbox. |
| **Capstone** | Real project: dataset + multi-step pipeline, importable/exportable as `.py` and `.ipynb` (nbformat v4). |
| **Mock Exam** | Timed seeded exam without Sensei. |
| **Radar** | 6-axis skill chart (Core Python, Data Cleaning, Pandas Analytics, Architecture & Performance, Speed & Shortcuts, Automation & ETL). |
| **Local Store** | Persistence seam (`DexieLocalStore` IndexedDB adapter + `MemoryLocalStore` adapter). |
| **Cloud Repository** | Cloud persistence seam (`SupabaseCloudRepository` + `MemoryCloudRepository`). |
| **Guest-to-Cloud Merge** | Idempotent `client_sync_id`-keyed merge of local progress into an account. |
| **Catalog** | `MissionCatalog`: the only way to read mission/branch/lesson/playbook/lab/capstone content. |
