# Barthon — Product Requirements Document (PRD)

**Produk:** Barthon — Personal Interactive Python Bootcamp & Practice Lab (Pemula → Professional)  
**Saudara kembar dari:** [Barcell](../Barcell) (Excel) dan [Barquery](../Barquery) (SQL). Fitur, mode belajar, pedagogi, sistem progres, dan arsitektur sync **sama persis**; domainnya adalah **pemrograman Python (CPython 3.12+ + `pandas` & `numpy`)**.  
**Pemilik / Pemakai Utama:** Fatkhul Barri (Penggunaan Pribadi Lintas Laptop & HP — Non-Komersial; akun lain boleh mendaftar untuk menyimpan progres sendiri)  
**Versi Dokumen:** 1.0 (Personal Supabase Cloud Sync + Multi-User Progress, Zero Commercial Bloat)  
**Tanggal:** 16 Desember 2026  
**Status:** Spesifikasi otoritatif, siap implementasi  
**Bahasa:** Bahasa Indonesia (istilah teknis, nama komponen UI, dan nama keyword/fungsi/library Python tetap dalam Bahasa Inggris standar)

> [!IMPORTANT]
> Dokumen ini adalah *single source of truth* untuk **Barthon** (rangkaian nama **Bar**ri + Py**thon**). Seluruh kode, konten kurikulum, dan modular agent skill di [`.agents/skills/`](./.agents/skills/) WAJIB merujuk ke pasal `PRD.md §X`. Sistem desain visual: [`design-system/barthon/MASTER.md`](./design-system/barthon/MASTER.md). Kosakata domain & arsitektur: [`GLOSSARY.md`](./GLOSSARY.md).

> [!NOTE]
> **Filosofi (sama dengan Barcell & Barquery):** Tidak ada Freemium/Pro paywall, billing, B2B cohort, nyawa/energi. 100% kurikulum Tier 0–5, 4 Career Labs, 3 Bootcamp Labs, Capstone, dan Barthon Sensei terbuka sejak hari pertama. Aplikasi **Local-First**: **CPython 3.12+ asli via Pyodide/WASM** (+ `numpy` & `pandas` lazy-loaded) + `IndexedDB` (`barthon_sandbox_v1`) langsung jalan offline setelah cache awal. **Supabase** opsional di proyek terpisah dengan tabel berprefiks **`bt_*`**; **setiap pengguna yang login menyimpan progres dan leaderboard miliknya sendiri** (multi-user, RLS `(select auth.uid()) = user_id`).

---

## Daftar Isi

- [§0 Metadata, Visi & Empat Pilar](#0-metadata-visi--empat-pilar-barthon)
- [§1 Tujuan Latihan Pribadi & Anti-Monotoni](#1-tujuan-latihan-pribadi--anti-monotoni)
- [§2 User Journey & Daily Bootcamp Rhythm](#2-user-journey--daily-bootcamp-rhythm)
- [§3 Arsitektur Kurikulum (Tier 0 → Tier 5 + 4 Career Labs)](#3-arsitektur-kurikulum-tier-0--tier-5--4-career-labs)
- [§4 Mode Belajar & Bootcamp Labs Interaktif](#4-mode-belajar--bootcamp-labs-interaktif)
- [§5 Pedagogical Python Studio (Core Engine)](#5-pedagogical-python-studio-core-engine)
- [§6 Grader 2-Layer & Barthon Sensei](#6-grader-2-layer--barthon-sensei-socratic-coach)
- [§7 Progres, FSRS-Lite & Mock Exam](#7-sistem-progres-retensi-fsrs-lite--personal-readiness-exam)
- [§8 UI/UX Dinamis & Mikro-Interaksi](#8-sistem-desain-uiux-dinamis--mikro-interaksi)
- [§9 Aksesibilitas (WCAG 2.2 AA)](#9-aksesibilitas--inklusivitas-wcag-22-aa)
- [§10 Arsitektur Teknis & Protokol Sync](#10-arsitektur-teknis--protokol-sinkronisasi-supabase)
- [§11 Skema Database & Kontrak Data Misi](#11-skema-database--kontrak-data-misi)
- [§12 Keamanan, Privasi & Anggaran Performa](#12-keamanan-privasi--anggaran-performa)
- [§13 Roadmap & Matriks Risiko](#13-roadmap--matriks-risiko-teknis)
- [Lampiran A — Pemetaan 1:1 Barcell → Barquery → Barthon](#lampiran-a--pemetaan-fitur-barcell--barquery--barthon-11)

---

## §0 Metadata, Visi & Empat Pilar Barthon

### §0.1 Ringkasan Eksekutif

**Barthon** adalah laboratorium latihan dan bootcamp interaktif pribadi untuk menguasai **Python** dari nol mutlak hingga level profesional: variabel & aritmetika pertama, `list`/`dict`/`tuple`/`set`, comprehension & cleaning teks/regex, tanggal & `csv`/`json`, `pandas` DataFrame & window/pivot analytics, generator & `@dataclass`, OOP/`Protocol`, kalkulasi finansial eksak `Decimal`, *What-If* `numpy`, forensik memori/mutabilitas, hingga optimasi kompleksitas Big-O.

Setiap sesi latihan terasa **dinamis, taktil, dan teknis layaknya bootcamp langsung**, bukan bacaan atau pilihan ganda:
- Menulis skrip langsung di **Python Editor** yang menjalankan **CPython 3.12+ sungguhan di browser** (Pyodide/WASM + `numpy`/`pandas` lazy-loaded) — bukan transpiler mainan. Shortcut: `Ctrl/Cmd+Enter` jalankan, `Tab`/`Shift+Tab` indentasi 4 spasi, `F4` siklus konstruksi Pythonic (`list↔tuple↔set`, `is None`, `how=inner/left/right/outer`, `reverse/ascending`), `Ctrl+/` komentar `# `, `Ctrl+Space` autocomplete dataset/builtin/`pandas`, `Ctrl+Shift+F` format & Style Mode (`concise` ↔ `typed` PEP-484), `Ctrl+Z/Y`.
- Melihat aliran data lewat **SVG Data-Flow Connectors** (dataset/variabel/kolom → baris transformasi → hasil) dan membedah eksekusi lewat **Execution X-Ray** (`sys.settrace` baris demi baris dengan snapshot variabel lokal, objek heap `id()`, dan preview DataFrame).
- Berpindah antar pengalaman agar tidak bosan: **Guided Python Studio** → **Keyboard Dojo** → **Broken Python Clinic** → **DataFrame Analytics Lab** → **Visual Python ETL Lab** → **Engine Lab (Heap · Step-Debugger · Big-O/What-If)** → **2-Minute Daily Drill** → **Capstone `.py` / `.ipynb`**.
- **Local-First** (`IndexedDB` + Pyodide) untuk offline, ditambah **Supabase Cloud Sync** multi-user pada proyek terpisah (`bt_*`).

### §0.2 Empat Pilar Barthon

| # | Pilar | Janji Latihan | Wujud Teknis Utama |
|---|---|---|---|
| 1 | **Zero-Monotony Bootcamp Variety** | "Setiap hari latihan segar — ngoding Python, kecepatan idiom, bedah bug memori/DataFrame, analitik, ETL, hingga Big-O." | 8 pengalaman interaktif terhubung + 12-week Heatmap + Daily Drill adaptif + maskot **Bari**. |
| 2 | **X-Ray Technical Depth** | "Paham *mengapa* dan *bagaimana* CPython mengeksekusi frame, reference, dan DataFrame." | Execution X-Ray (`sys.settrace`), SVG Data-Flow Connectors (6 slot colorblind-safe), Heap Aliasing Graph (`id()`), Error Anatomy (baris & kolom), Big-O Scaling Profiler. |
| 3 | **Indonesian Workplace Realism** | "Dataset dan kasus persis seperti dunia kerja Indonesia." | Kas warung, POS kafe, rekonsiliasi marketplace vs mutasi bank, payroll PPh 21, stok gudang, KPR/NPV/IRR; PPN 11% dengan `Decimal`; toggle Style `concise` ↔ `typed` (PEP-484) & keymap Win ↔ macOS. |
| 4 | **Personal Mastery Engine** | "100% terbuka, tanpa paywall/nyawa, fokus total pada kenaikan skill terukur." | Grader 5 dimensi (hidden seeds + anti-mutasi input + Big-O check), Rubrik 3-Bintang, 6-Axis Skill Radar, FSRS-Lite, Personal Readiness Mock Exam, Supabase Cloud Sync multi-user. |

---

## §1 Tujuan Latihan Pribadi & Anti-Monotoni

### §1.1 Mengapa Belajar Python Gagal atau Cepat Bosan
1. **Monoton:** Kursus video atau soal cetak `print("Hello")` berulang tanpa konteks data nyata.
2. **Penilaian dangkal:** Hanya membandingkan `stdout` di 1 kasus uji. Kode yang *hardcode*, memodifikasi `list` masukan secara diam-diam (*in-place side-effect*), memakai float biner untuk Rupiah, atau memakai nested loop $O(n^2)$ lolos begitu saja.
3. **Kesenjangan alat profesional:** Banyak kursus berhenti di loop dasar; tidak melatih `Decimal`, `itertools`, `@dataclass`, `pandas` anti fan-out merge, heap aliasing, maupun Big-O vectorization.
4. **Friksi setup:** Harus instal Python/venv/Jupyter/pandas lokal; pesan traceback panjang yang membingungkan pemula.

### §1.2 Prinsip Dinamika UI/UX Bootcamp Barthon
- **Aksi Langsung di Detik ke-0:** Landing page langsung memuat editor Python mini live lengkap dengan output & SVG connector (hasil awal pra-hitung tampil instan sementara Pyodide melakukan warm-up di Worker).
- **Tactile Micro-Feedback:** Audio opsional (Web Audio, mute default), highlight ring `< 80ms`, animasi bintang, Live Keystroke HUD.
- **Visual Variety Across Modes:** IDE Split-Screen (Studio), Keyboard Arcade (Dojo), Forensic Inspector (Clinic), Field-Zone + Live Chart (`Analytics Lab`), Applied-Steps Time-Travel (`Visual ETL Lab`), Heap Graph + Step-Debugger + Big-O Heatmap (`Engine Lab`).

---

## §2 User Journey & Daily Bootcamp Rhythm

### §2.1 Alur Latihan

```mermaid
flowchart TD
    A["Landing: Live Mini-Python 0 detik"] --> B{"Pilih Titik Mulai"}
    B -->|"Ukur Level Dulu"| C["Diagnostic Placement Test (8 soal adaptif)"]
    B -->|"Langsung Bootcamp"| D["Bento Bootcamp Hub (/dashboard)"]
    B -->|"Cari Referensi"| P["Interactive Python Playbook (90+ fungsi/idiom live)"]
    C --> D
    D --> E["Local-First: Pyodide CPython + IndexedDB (otomatis aktif)"]
    E --> F{"Sinkron Lintas Perangkat / Simpan Progres?"}
    F -->|"Daftar / Login Supabase"| G["Idempotent Guest-to-Cloud Merge (per user)"]
    F -->|"Tetap Lokal Saja"| H["Latihan Offline Penuh"]
    G --> H
    H --> I["Rotasi: Guided Studio / Dojo / Clinic / Labs / Daily Drill"]
    I --> J["Capstone (.py / .ipynb) & Personal Readiness Mock Exam"]
```

### §2.2 Ritme Harian (15–30 Menit / Hari)

| Tahap | Durasi | Mode | Manfaat Teknis |
|---|---|---|---|
| 1. Pemanasan Memori | 2–3 mnt | **Daily Drill (FSRS-lite)** | Retensi fungsi/idiom + streak |
| 2. Sesi Inti | 10–15 mnt | **Guided Studio** atau **Lab** (Analytics/ETL/Engine) | Modul baru (`★2`/`★3`) |
| 3. Refleks & Forensik | 3–5 mnt | **Keyboard Dojo** atau **Broken Python Clinic** | Kecepatan idiom tanpa mouse & debugging nyata |
| 4. Evaluasi Mingguan | 15–30 mnt | **Capstone `.py`/`.ipynb`** atau **Mock Exam** | Ketahanan pada dataset acak & ekspor kode/notebook nyata |

---

## §3 Arsitektur Kurikulum (Tier 0 → Tier 5 + 4 Career Labs)

Seluruh Tier terbuka bebas (**38 misi inti across Tier 0–5**, masing-masing memiliki **4 cabang statis**: `Dasar → Variasi → Kompleks → Mastery` = **152 skenario terkurasi** + generator `dynamic(seed)` tak terbatas). Setiap misi memuat **`DeepLessonSpec`**: **Konsep Inti**, **Model Matematis/Logika + Pemetaan Variabel ke Memori/DataFrame + Contoh Angka**, **Bedah Sintaks & Alur Eksekusi CPython**, serta **Rasional "Kenapa Pakai Ini?"** (*Bad Way vs Pro Way*).

### §3.0 Tier 0 — Python Dari Nol Mutlak (5 Misi × 4 Cabang + Dinamis)
- **0.1 Variabel, Tipe Dasar & Aritmetika Kas Warung:** `int`, `float`, `str`, `bool`, assignment, operator `+ - *` pada transaksi warung.
- **0.2 Prioritas Operator (PEMDAS), `/` vs `//` & `%`, Tanda Kurung:** membedakan pembagian float vs floor division dan sisa bagi (pecahan kembalian / lusin).
- **0.3 Teks, `f-string`, Pemformatan Rupiah & Persen:** `f"Rp {nilai:,.0f}"`, `.upper()`, `.strip()`, penggabungan teks aman.
- **0.4 Percabangan `if / elif / else` & Logika Boolean:** `== != < > and or not`, diskon bertingkat & kelayakan transaksi.
- **Boss 0 (0.5) — Perulangan `for` Pertama & Rekap Warung:** akumulator `total`, `sum()`, `len()`, `min()`, `max()` pada daftar kas harian.

### §3.1 Tier 1 — Struktur Data & Muscle Memory (7 Misi × 4 Cabang + Dinamis)
- **1.1 Float Trap, `Decimal` & PPN 11%:** mengapa `0.1 + 0.2 != 0.3`, `Decimal("0.11")`, `ROUND_HALF_UP` untuk akuntansi Rupiah.
- **1.2 `None`, Truthiness & Safe Fallback:** `is None` vs `== None`, jebakan `0`/`""`/`[]` falsy saat memeriksa diskon/stok kosong.
- **1.3 `list`, Indexing & Slicing:** `items[0]`, `items[-1]`, `items[start:stop:step]`, `.append()` vs `sorted()` non-mutating.
- **1.4 `dict` Lookup, `.get()` & Frekuensi:** pencarian $O(1)$, `dict.get(k, 0)`, agregasi per kategori warung/kafe.
- **1.5 `tuple` Unpacking & Operasi `set`:** immutable records, unpacking `(nama, qty, harga)`, union/intersection/difference (`| & -`).
- **1.6 Modular `def` Functions, Parameter Default & PEP-484:** pure function, menghindari mutable default `[]`, docstring & type hints.
- **Boss 1 (1.7):** Laporan Kas Kecil & Rekap Harian Kafe.

### §3.2 Tier 2 — Pythonic Idioms, Text Cleaning, Tanggal & CSV/JSON (7 Misi × 4 Cabang + Dinamis)
- **2.1 Comprehension, `enumerate` & `zip`:** list/dict/set comprehension, membungkus indeks & pasangan kolom tanpa `range(len(...))`.
- **2.2 Pembersihan Teks Forensik (`str`):** `.strip()`, `.split()`, `.join()`, `.replace()`, `removeprefix`, normalisasi nomor HP/SKU kotor.
- **2.3 Regex (`re`) untuk Ekstraksi & Validasi:** `re.search`, `re.findall`, `re.sub`, named group pada catatan invoice & log chat.
- **2.4 Tanggal & Waktu Bisnis (`datetime`):** `date`, `datetime`, `timedelta`, `strptime`/`strftime`, jatuh tempo & keterlambatan invoice.
- **2.5 Validasi & `try / except` Spesifik:** menangkap `ValueError`/`KeyError`/`ZeroDivisionError` secara sempit (anti bare `except:`).
- **2.6 Parsing `csv` / `json` & Hash Join $O(1)$:** membaca CSV/JSON ke `list[dict]`, membangun indeks `dict` agar join tidak memicu fan-out atau $O(n^2)$.
- **Boss 2 (2.7):** Rekonsiliasi Marketplace vs Mutasi Bank.

### §3.3 Tier 3 — Data Analytics & Executive Reporting dengan `pandas` (6 Misi × 4 Cabang + Dinamis)
- **3.1 `Series`, `DataFrame`, `.loc` & `.iloc`:** seleksi kolom, boolean mask `(df["a"] > 0) & (df["b"] == "X")`, `.copy()` aman.
- **3.2 Missing Values (`isna`/`fillna`), Tipe & Accessor `.str`/`.dt`:** membersihkan angka kotor, `pd.to_numeric(..., errors="coerce")`, `.str.strip()`, `.dt.to_period("M")`.
- **3.3 `groupby` & Named Aggregation (`.agg()`):** `sum`, `mean`, `nunique`, `size` vs `count`, `dropna=False` untuk kategori kosong.
- **3.4 Relational `pd.merge` & Anti Fan-Out:** `inner`/`left`/`outer`, `validate="many_to_one"`, pre-agregasi sebelum merge `1:N:M`.
- **3.5 Window Functions, `pivot_table` & Pareto SKU:** `.rank(method="dense")`, `.cumsum()`, `.shift()`, `.rolling(3).mean()`, `median` vs `mean` saat outlier, Target vs Actual.
- **Boss 3 (3.6):** Dashboard Performa Penjualan Nasional Multi-Cabang.

### §3.4 Tier 4 — Modern Python, Functional Pipelines & ETL (6 Misi × 4 Cabang + Dinamis)
- **4.1 Generators (`yield`) & `itertools`:** lazy streaming dataset besar, `islice`, `chain`, `groupby` (`itertools`), `accumulate`.
- **4.2 Functional Python (`sorted`, `functools`):** multi-key sorting, `partial`, `reduce`, `lru_cache` untuk perhitungan berulang.
- **4.3 Pemodelan Domain Terketik dengan `@dataclass`:** `frozen=True`, `field(default_factory=...)`, validasi `__post_init__`, `Enum`.
- **4.4 Reshaping Data (`melt`, `explode`) & Nested JSON:** `pd.json_normalize`, unpivot laporan bulanan melebar ke format rapi (*tidy data*).
- **4.5 Rekursi & Penelusuran Hirarki:** struktur organisasi, kategori bertingkat, Bill of Materials (BOM) dengan *cycle guard* `visited: set`.
- **Boss 4 (4.6):** Pipeline ETL Ekspor POS Multi-Cabang (kompatibel Month-2 Refresh).

### §3.5 Tier 5 — Professional: Architecture, Finance, Memory & Performance (7 Misi × 4 Cabang + Dinamis)
- **5.1 OOP Bersih, Komposisi & `Protocol`:** structural typing tanpa pewarisan rapuh, dependency injection di Python.
- **5.2 Pemodelan Finansial Eksak:** amortisasi KPR (`PMT`), `FV`/`PV`, `NPV`, `IRR` (bisection/Newton) berbasis `Decimal`.
- **5.3 What-If Goal Seek & Matriks Sensitivitas 2D (`numpy`):** vektorisasi array 2D (suku bunga × tenor, harga × volume).
- **5.4 Memori, Aliasing & Mutabilitas:** referensi `is` vs `==`, shallow `copy()` vs `copy.deepcopy()`, late-binding closure trap.
- **5.5 Performa Algoritma & Vektorisasi:** mengubah pencarian/dedup $O(n^2)$ menjadi $O(n)$ (`set`/`Counter`) & mengganti `.iterrows()` dengan operasi vektor `pandas`/`numpy`.
- **5.6 Kontrak Defensif & Invarian Data:** `assert`/custom exception terstruktur, sanitasi input, dan pencegahan injeksi/path traversal pada payload.
- **Boss 5 (5.7):** Model Kelayakan Bisnis + Sensitivitas 2D + Generator Laporan Otomatis (`.py` & `.ipynb` exportable).

### §3.6 Empat Career Specialization Labs (Terbuka Penuh — 4 Track × 3 Tantangan = 12 Kasus)
1. **Finance & Accounting:** rekonsiliasi bank otomatis, aging piutang, proyeksi laba rugi & KPR.
2. **Data & Business Analyst:** cohort retention `pandas`, top-N per segmen, ETL data kotor.
3. **HR & People Ops:** kalkulasi payroll & PPh 21 progresif, rekap lembur & masa kerja.
4. **Sales, Supply Chain & UMKM Ops:** HPP & margin SKU, reorder point stok, rekap omzet marketplace.

---

## §4 Mode Belajar & Bootcamp Labs Interaktif

| Mode | Rute | Tujuan & Mekanik |
|---|---|---|
| **0. Hero Mini-Python** | `/` | Editor Python mini + output & SVG Connector menyala detik ke-0. |
| **1. Placement Test** | `/placement` | 8 soal adaptif (*staircase*) dengan editor mini live; rekomendasi Tier & Skill Radar awal. |
| **2. Guided Python Studio** | `/learn/[tier]/[slug]` | Split-screen IDE: **Materi & Logika** (`DeepLessonSpec`), Maskot **Bari** reaktif, Step Checklist, Autocomplete, SVG Connectors, Execution X-Ray (`sys.settrace`), Grader 5 Dimensi, Sensei 3-Tahap. **Mode Tutorial** (popup Bari menunjuk baris di editor + variabel/kolom di Dataset Explorer, dengan **Shadow Text** ghost code) vs **Mode Challenge** (tanpa bantuan, jawaban dimasking). Setelah selesai: Bari bertanya **"Lanjut materi berikutnya, atau latihan lagi?"** → cabang soal baru / lebih kompleks. |
| **3. Keyboard Dojo** | `/dojo` | Arena berwaktu (6 arena): ketik ulang idiom Python, shortcut editor, kecepatan refactor, deteksi tombol Win/macOS, No-Mouse lock, combo streak, Personal Best. |
| **4. Broken Python Clinic** | `/clinic`, `/clinic/[slug]` | Debug forensik (14 kasus): mutable default, shallow copy leak, `0.1+0.2`, late-binding closure, mutasi saat iterasi, `pd.merge` fan-out, `SettingWithCopy`, `%m`/`%M`, bare `except`, dll + kuis akar masalah. |
| **5. Bootcamp Labs** | `/labs`, `/labs/analytics`, `/labs/etl`, `/labs/engine` | (a) **DataFrame Analytics Lab** (6 tantangan): Field-Zone Rows/Columns/Values/Filters → `pandas` `groupby`/`pivot_table`/window + Live Chart; (b) **Visual Python ETL Lab** (4 pipeline): Applied Steps → fungsi Python berantai + **Month-2 Refresh Simulation**; (c) **Engine Lab** (9 lab): Memory & Mutability Heap Visualizer (`id()`), Step-Debugger & Exception Forensics (`sys.settrace`), Big-O Benchmark & 2D Financial Sensitivity Heatmap. |
| **6. 2-Minute Daily Drill** | `/drill` | FSRS-lite (60 kartu lintas Tier 0–5): kode cepat, tebak bug, tebak output, shortcut. |
| **7. Interactive Python Playbook** | `/playbook`, `/playbook/[fn]` | Kamus 90+ fungsi/idiom Python & `pandas`, padanan Indonesia, jebakan umum, **sandbox editable di tiap halaman**. |
| **8. Capstone `.py`/`.ipynb` & Mock Exam** | `/capstone`, `/capstone/[slug]`, `/exam` | Proyek skema+dataset+pipeline nyata (4 capstone) dengan impor/ekspor **`.py` dan `.ipynb` (Jupyter Notebook)**; Mock Exam seeded (`mulberry32`) tanpa Sensei. |
| **9. Hub & Ranking** | `/dashboard`, `/tracks`, `/leaderboard`, `/settings` | Bento hub, ScrollJourneyTimeline Tier 0–5, leaderboard publik opt-in antar pengguna, pengaturan & akun cloud. |

---

## §5 Pedagogical Python Studio (Core Engine)

### §5.1 Arsitektur Tiga Lapisan (Hasil Deepening Review)
1. **Engine Layer (`src/lib/python/`):** Satu coordinator **`PythonEngine`** (`run`, `reset`, `analyze`, `traceXRay`, `benchmark`, `fork`, `dispose`) di atas satu seam sempit **`WorkerTransport`** (`BrowserWebWorkerTransport` untuk browser & `NodeWorkerThreadTransport` untuk test/Vitest). Di dalam worker Pyodide berjalan satu **CPython Harness** yang menangani: capability sandbox + `ast.parse()` analisis `CodeShape`, eksekusi namespace terisolasi (`fork()`), serta `sys.settrace` untuk X-Ray, Heap Graph, dan Step-Debugger. Di sisi TS, **`scanPython()`** menyediakan tokenisasi lossless `< 1 ms` untuk UI highlight, Style toggle, dan `F4` cycler.
2. **Editor/Output Layer (`src/components/studio/`):** `PythonEditor` (`<textarea>` aksesibel + overlay highlight + ghost Shadow Text + smart 4-space indent), `OutputInspector` (tab Return/Console, `DataFrameGrid` `role="grid"`, `VariablesWatch`), `DatasetExplorer` (tree dataset/variabel/kolom/dtype), `ErrorAnatomy`, state machine `READY → EDIT → RUN → RESULT`.
3. **Pedagogical Overlay Layer:** SVG Data-Flow Connectors `pointer-events: none` + range border colorblind-safe (`--color-ref-1..6` + `--dash-ref-1..6` + badge `[1]..[6]`), Bari Tutorial Popup, StructurePreviewLive (Slice/Venn/Mutability visual).

### §5.2 Canonical Python Text & Style Mode Toggle (`concise` ↔ `typed`)
- Kode disimpan sebagaimana diketik; toggle `styleMode: "concise" | "typed"` menambahkan/menyembunyikan anotasi tipe PEP-484 pada definisi `def` & merapikan spasi saat tampil/`Format` (`Ctrl+Shift+F`).
- Wajib dijaga byte-per-byte: string literal `'...'`, `"..."`, triple quotes `'''...'''`/`"""..."""`, raw/byte/f-strings, dan komentar `# ...`.
- Input tidak lengkap (kutip/kurung tak tertutup) tidak boleh membuat scanner crash.

### §5.3 Keyboard State Machine & `F4` Pythonic Cycler
- `READY` → ketik langsung (`EDIT`) → `Ctrl/Cmd+Enter` (`RUN`) → `RESULT`.
- `Tab` = 4 spasi / indent blok terpilih; `Shift+Tab` = dedent; `Enter` mempertahankan indentasi dan menambah 4 spasi setelah `:`.
- `F4` menyiklus token di kursor: delimiter koleksi `[...]` ↔ `(...)` ↔ `{...}` atau `list(`↔`tuple(`↔`set(`; pengecekan `== None` → `is None` → `is not None`; parameter `how="inner"` → `"left"` → `"right"` → `"outer"`; arah urut `reverse=False` ↔ `True` / `ascending=True` ↔ `False`.
- `F6`/`Shift+F6` memindahkan fokus Brief → Editor → Output → Dataset Explorer tanpa *keyboard trap*.

### §5.4 SVG Data-Flow Connectors & Execution X-Ray
- Maks **6** connector serentak (`+N referensi` badge jika lebih), mode **Precedents** (dataset/variabel sumber → ekspresi) dan **Dependents** (variabel/kolom hasil → sumber).
- **Execution X-Ray (`Ctrl+Shift+X`)** menjalankan `sys.settrace` pada `fork()` dan menampilkan urutan langkah nyata (`stepIndex`, `line`, `locals`, `changedKeys`, `stdoutDelta`, serta DataFrame preview maks `10×8`) dengan penjelasan Bahasa Indonesia.

---

## §6 Grader 2-Layer & Barthon Sensei Socratic Coach

### §6.1 Layer 1 — Deterministic 5-Dimension Grader

| Dimensi | Apa yang Diuji | Pengaruh Bintang |
|---|---|---|
| **D1 — Output / Return / DataFrame Equivalence** | Nilai target (`variable`, `callable(testCalls)`, `stdout`, `dataframe`, atau `stateChecks`) pada data terlihat **dan** seluruh `hiddenSeeds` (`extra_rows`, `none_nan`, `duplicate_keys`, `dirty_text`, `empty_input`, `extreme_outlier`), toleransi float `1e-6`, `NaN == NaN` di DataFrame | Syarat `★1` |
| **D2 — AST Structure & Anti-Hardcode** | `ast.parse()` CPython: bukan konstanta hardcode dari output, tidak `onlyConstants`, memenuhi `requiredConstructs` & bebas `forbiddenConstructs` | Syarat `★2` |
| **D3 — Input-Shape, Order & Non-Mutation Invariance** | Hasil tetap konsisten pada seed teracak/fan-out (`shuffle_order`, `fanout`) **dan** input koleksi/DataFrame tidak terkorupsi *in-place* bila `mustPreserveInputs` aktif | Syarat `★2` |
| **D4 — Pythonic Hygiene & PEP-8 Idioms** | Lint AST: bare `except:`, mutable default `def f(x=[])`, `== None`/`!= None`, `x == float('nan')`, `range(len(x))` tanpa perlu, shadowing built-ins (`sum`, `list`, `dict`, `id`, `max`, `min`), `if` nesting `> 3` | Syarat `★3` |
| **D5 — Complexity & Vectorization** | Larangan `.iterrows()` pada tugas vektorisasi, anggaran langkah/waktu vs referensi (`≤ 2.0×`) atau uji penskalaan Big-O (`scalingSizes`) untuk menangkap solusi $O(n^2)$, serta hint tahap 3 (membatalkan `★3`, tetap `★2`) | Syarat `★3` |

Grader menerima `GradingSpec` sempit dan mengembalikan diagnostik `{ code, params }`; teks Indonesia berada di konten (`src/data/copy/diagnostics.ts`), bukan di engine.

### §6.2 Layer 2 — Barthon Sensei
- **Hint Ladder 3 Tahap:** (1) Nudge Konseptual → (2) Struktur & Fungsi/Method → (3) Kerangka placeholder (`def hitung(❬data❭): ...`).
- **Tanpa kuota/paywall.** Terkunci otomatis pada Mock Exam.
- **Anti-Spoiler Validator:** ekstrak blok kode Python dari respons LLM, uji dengan D1 di `fork()`; jika langsung lulus → dibuang dan diganti petunjuk Sokratik lokal. Tanpa `OPENAI_API_KEY`, **AST-Aware Socratic Engine** lokal berjalan deterministik.

---

## §7 Sistem Progres, Retensi FSRS-Lite & Personal Readiness Exam

1. **Anti-Frustrasi:** nol nyawa/energi, percobaan tak terbatas, setiap error membuka Error Anatomy & X-Ray.
2. **3-Star Rubric:** `★1` Accurate, `★2` Robust & Pythonic, `★3` Pro Efficiency; *max-star* permanen.
3. **XP, Level & Heatmap:** misi `10 XP`/bintang (`2×` Boss), Daily Drill `15`, Clinic `5`/bug, Dojo `1`/combo, Labs `25`. `XP_level(n) = round(100 × n^1.5)`. Gelar: *Script Rookie* → *Loop Runner* → *Pythonic Crafter* → *DataFrame Pro* → *Pipeline Alchemist* → *Barthon Architect*. 12-Week Heatmap & Personal Best.
4. **6-Axis Skill Radar (`0–100`):** **Core Python**, **Data Cleaning**, **Pandas Analytics**, **Architecture & Performance**, **Speed & Shortcuts**, **Automation & ETL**; bobot Tier `0.4..1.4` × retensi `0.85..1.0` + tombol *"Lihat sebagai tabel"*.
5. **FSRS-Lite:** `interval × 2.5` (cepat & benar), `× 1.5` (lambat & benar), reset `1 hari` (salah).
6. **Mock Exam:** ujian berwaktu dengan dataset termutasi deterministik (`mulberry32(hash(seed))`), tanpa Sensei, laporan kesiapan per dimensi + rekomendasi modul ulang.
7. **Placement & Onboarding Tier:** pertama kali user ditanya level (Tier 0–5); Pemula → materi pemula, Pro → langsung materi pro.

---

## §8 Sistem Desain UI/UX Dinamis & Mikro-Interaksi

> Sumber kebenaran visual: [`design-system/barthon/MASTER.md`](./design-system/barthon/MASTER.md), `tokens.css`, `tokens.json`, `pages/`.

- **Arah Visual:** *Precision REPL × Tactile Mastery* — Dual **Light "Precision Paper REPL"** & **Dark "Slate/OLED REPL"** via `next-themes`.
- **Palet WCAG 2.2 AA:** **Python Cobalt-Cyan** (`#0369A1` light / `#38BDF8` dark) untuk aksi & progres; **Warm Python Gold** (`#B45309` light / `#FBBF24` dark) untuk streak/bintang/combo. Ref-1..6 colorblind-safe dipertahankan.
- **Tipografi:** `Plus Jakarta Sans` (UI) + `JetBrains Mono` (`tabular-nums`) untuk Python code, hasil numerik, nomor baris, timer, XP.
- **Ikon:** `lucide-react` saja — nol emoji sebagai ikon UI.
- **Maskot Bari:** 7 mood (`idle, waving, thinking, cheering, celebrating, encouraging, streak_fire`).
- **Kinetic UI:** `ScrollProgressBar`, `ParallaxBackdrop`, `ScrollJourneyTimeline` (Tier 0–5), `SpotlightCard`, `AnimatedCounter`, `CelebrationBurst`, Landing **Math/Logic ↔ Python Morph Explorer**.
- **Command Palette (`Cmd/Ctrl+K`)**, **Mobile Snippet Deck (`<768px`, `≥44×44px`, `env(safe-area-inset-bottom)`)**, **Live Keystroke HUD**, audio opsional.

---

## §9 Aksesibilitas & Inklusivitas (WCAG 2.2 AA)

- DataFrame grid `role="grid"` + `columnheader/rowheader/gridcell`, `aria-rowcount`, roving tabindex; editor memakai `<textarea>` native (screen-reader friendly) dengan overlay `aria-hidden`.
- `aria-live="polite"` mengumumkan status run (`x ms`), error + baris/kolom, hasil grader.
- Warna tidak pernah berdiri sendiri: warna + pola garis + badge `[1]..[6]`, status = ikon + teks.
- Alternatif keyboard untuk semua drag (`+ Rows/+ Columns/+ Values/+ Filters`, reorder/hapus langkah ETL via tombol).
- `prefers-reduced-motion` menonaktifkan animasi dash connector, confetti, getar error.

---

## §10 Arsitektur Teknis & Protokol Sinkronisasi Supabase

### §10.1 Stack
Next.js 15 App Router (TS strict), React 19, Tailwind v4, Radix/`shadcn/ui` primitives, `lucide-react`, `next-themes`, `react-resizable-panels`, `cmdk`, `framer-motion`; **`pyodide` (CPython 3.12+ WASM + lazy `numpy` & `pandas`)**, `dexie` (`barthon_sandbox_v1`), Supabase Auth + Postgres + RLS, `drizzle-orm`, `zod`, `vitest`.

### §10.2 Aturan Arsitektur (Hasil Architecture Review Barcell & Barquery — Wajib)
1. **Logika di TS/Python biasa, React = adapter ≤ 150 baris (provider) / ≤ 300 baris (komponen).** Tidak ada logika yang di-export dari `.tsx`, tidak ada komponen dengan > 8 `useState`.
2. **Satu `PythonEngine` + `WorkerTransport` seam:** `BrowserWebWorkerTransport` dan `NodeWorkerThreadTransport` mengimplementasikan 3 metode sempit; RPC, watchdog, dan fork pooling tinggal satu kali di `PythonEngine`.
3. **Security Guard & AST Analysis di CPython Harness:** `ast.parse()` dan capability-restricted `__builtins__`/import hook berjalan di dalam CPython sandbox; TS `scanPython()` murni untuk token UI lossless.
4. **Satu `sys.settrace` tracer non-rewriting** melayani Execution X-Ray, Heap Graph, dan Step-Debugger.
5. **Grader internal terpecah (`d1..d5` < 250 LOC)** di balik satu interface `gradeSubmission`.
6. **Persistence adalah seam:** `LocalStore` (`DexieLocalStore` + `MemoryLocalStore`) dan `CloudRepository` (`SupabaseCloudRepository` + `MemoryCloudRepository`). Tes tidak boleh me-mock Supabase/Provider.
7. **Setiap entitas tersinkron didefinisikan SEKALI** (zod schema → tipe → sanitiser → row mapper).
8. **Konten = data inert**: satu berkas per misi/cabang, tanpa import dari engine; dimuat lewat `MissionCatalog`. Arah dependensi: `content ← catalog ← engine/store ← UI`.
9. **Grader mengembalikan kode `{ code, params }`, bukan prosa.**
10. Tinjau ulang arsitektur sebelum berkas mana pun melewati ~400–600 baris.

### §10.3 Protokol *Idempotent Guest-to-Cloud Merge* (`POST /api/sync/merge`)
Identik dengan Barcell & Barquery: `client_sync_id` UUID; `bt_sync_logs` idempotency gate; `best_stars = max`, `xp_total` & `streak_current` dihitung ulang dari union log; draft lebih lama diarsipkan `is_conflict_archive = true`; preferensi lokal terbaru diadopsi hanya bila profil cloud masih default; fallback backup JSON di `/settings`.

### §10.4 Multi-User
Siapa pun dapat mendaftar (Magic Link / Email+Password / Google). Data tiap akun terisolasi RLS pada proyek Supabase terpisah milik Barthon (`bt_*`). Leaderboard menampilkan hanya akun yang opt-in (`bt_users.leaderboard_opt_in`).

---

## §11 Skema Database & Kontrak Data Misi

### §11.1 Skema Supabase Khusus Barthon (Prefix `bt_` di Proyek Supabase Terpisah)

| Tabel | Kunci | Kolom Inti |
|---|---|---|
| `bt_users` | `id (uuid PK → auth.users)` | `email`, `display_name`, `style_mode ('concise'\|'typed')`, `os_keymap ('win'\|'mac')`, `theme`, `audio_enabled`, `reduced_motion`, `leaderboard_opt_in`, `preferences_updated_at`, `xp_total`, `streak_current`, `longest_streak`, profil tier (`selected_tier`, `preferred_mode`, `onboarding_completed`), `updated_at` |
| `bt_sync_logs` | `client_sync_id (PK)` | `user_id`, `summary_json`, `processed_at` |
| `bt_user_mission_progress` | `PK(user_id, mission_id)` | `best_stars (0..3)`, `best_efficiency_score`, `attempts_count`, `first_completed_at`, `last_attempt_at` |
| `bt_mission_attempts` | `id (uuid)` | `user_id`, `local_attempt_id (unique per user)`, `mission_id`, `submitted_code (text)`, `diagnostics (jsonb)`, `stars_earned`, `duration_ms`, `hints_used`, `created_at` |
| `bt_spaced_repetition_items` | `PK(user_id, concept_key)` | `stability`, `interval_days`, `next_review_at`, `last_quality`, `review_count` |
| `bt_saved_drafts` | `id (uuid)` | `user_id`, `mission_id`, `snapshot_json ({code, cursor, styleMode})`, `snapshot_hash`, `is_conflict_archive`, `updated_at` |
| `bt_dojo_records` | `PK(user_id, arena_slug)` | `best_score`, `best_combo`, `best_time_ms`, `accuracy_pct`, `updated_at` |
| `bt_daily_activity_log` | `PK(user_id, date_key)` | `xp_earned`, `sessions_count` |
| `bt_mock_exam_sessions` | `id (uuid)` | `user_id`, `seed`, `score_pct`, `stars_breakdown`, `radar_snapshot`, `completed_at` |

Semua tabel: RLS `(select auth.uid()) = user_id`; leaderboard lewat RPC/view `SECURITY DEFINER` terbatas pada akun opt-in. Trigger `auth.users → bt_users` untuk bootstrap multi-user.

### §11.2 Kontrak Misi (`MissionSpec`)
`id, tier, slug, isBoss, titleId, briefId, datasetId, starterCode, gradingSpec { referenceCode, checkTarget, stateChecks?, requiredConstructs, forbiddenConstructs, hiddenSeeds[], mustPreserveInputs?, complexityBudget? }, steps[], deepLesson, branches[], skillWeights (Σ = 1.0), conceptKeys[]`.

---

## §12 Keamanan, Privasi & Anggaran Performa

- **Sandbox Python:** timeout `3.000 ms` (Worker `terminate()`), maks `5.000` baris DataFrame diambil / `1.000` ditampilkan, panjang skrip ≤ `20.000` karakter; langkah trace/loop sandbox ≤ `100.000` iterasi.
- **Isolasi:** Pyodide berjalan di Web Worker terisolasi; modul jembatan host/jaringan/sistem (`js`, `pyodide_js`, `micropip`, `subprocess`, `os.system`, `socket`, `urllib`, `http`, `ctypes`, `open` di luar `/sandbox`) diblokir di AST guard + restricted import hook.
- **`.py` / `.ipynb` Safe Bounds:** impor ≤ `2 MB` & ≤ `200` cell; ekspor valid nbformat v4.
- **Privasi:** `/api/coach/hint` hanya menerima kode pengguna + ringkasan struktur dataset, bukan data baris rahasia; kunci LLM hanya di server env.
- **Anggaran Performa:** boot Pyodide lazy non-blocking (`numpy`/`pandas` hanya dimuat bila dibutuhkan), eksekusi skrip biasa `< 30 ms`, grader Layer-1 `< 400 ms` termasuk hidden seeds, X-Ray `< 250 ms`.

---

## §13 Roadmap & Matriks Risiko Teknis

| Risiko | Mitigasi |
|---|---|
| Ukuran Pyodide + `numpy`/`pandas` memperlambat first load | Hosting aset statis tercache + Worker lazy boot + `numpy`/`pandas` on-demand hanya di Tier 3–5/Labs; landing Hero menampilkan preview awal instan sambil engine warm-up. |
| Timeout infinite loop Python (`while True: pass`) tidak dapat di-interrupt JS single-thread | Jalankan di Worker + watchdog `terminate()` + auto re-boot & replay dataset aktif. |
| Kesetaraan DataFrame `NaN != NaN` & perbedaan dtype int/float setelah seed `none_nan` | Normalisasi pembanding DataFrame di CPython (`np.isclose` / null-sentinel konsisten). |
| `sys.settrace` membanjiri langkah pada internal `pandas` | Filter ketat `frame.f_code.co_filename == "<barthon_user>"` + `try ... finally: sys.settrace(None)` + cap `maxSteps`. |
| Penulisan konten sangat besar (38 misi × 4 cabang + 90 Playbook + 19 Labs) | Konten inert modular per berkas + integrity test otomatis menjalankan seluruh `referenceCode` via Pyodide hingga semua ★3. |
| Pengguna belum set env Supabase | `isSupabaseConfigured()` — app 100% jalan lokal; cloud aktif begitu env diisi. |
| Layar HP sempit saat menulis Python | Mobile Snippet Deck (`≥44px`, tombol `Tab` 4 spasi, `:`, `()`, `[]`, `{}`, `F4` cycler, tap-to-insert kolom/variabel) + badge *"Best on Desktop Keyboard"* untuk Dojo/Capstone. |

---

## Lampiran A — Pemetaan Fitur Barcell → Barquery → Barthon (1:1)

| Barcell (Excel) | Barquery (SQL) | Barthon (Python) |
|---|---|---|
| Spreadsheet Studio + HyperFormula | SQL Studio + PGlite | **Python Studio + Pyodide (CPython 3.12+ + `numpy`/`pandas`)** |
| Grid sel + Formula Bar | `SqlEditor` + `ResultGrid` + `SchemaBrowser` | **`PythonEditor` + `OutputInspector` (Console/Return/DataFrame/Locals) + `DatasetExplorer`** |
| Regional Lexer `,` ↔ `;` | SQL Scanner + Keyword-Case `UPPER` ↔ `lower` | **`scanPython()` + Style Toggle `concise` ↔ `typed` (PEP-484)** |
| `F4` Ref Cycler (`$A$1`) | `F4` Join/Sort/Union Cycler + Join-Venn | **`F4` Pythonic Cycler (`[]↔()↔{}`, `is None`, `merge how`, `reverse/asc`) + Structure Preview** |
| Formula X-Ray (AST leaf→root) | Query X-Ray (urutan klausa SQL) | **Execution X-Ray (`sys.settrace` frame/locals/DataFrame per langkah)** |
| SVG Data-Flow (sel → sel) | SVG Data-Flow (tabel.kolom → hasil) | **SVG Data-Flow (dataset/variabel/kolom → baris → output)** |
| D1–D5 Grader (Autofill Invariance) | D1–D5 Grader (Order & Fan-out Invariance) | **D1–D5 Grader (Equivalence, AST, Invariance & Anti-Mutation, PEP-8 Hygiene, Big-O/Vectorization)** |
| Shadow Font tutorial | Shadow Text + Bari Popup | **Shadow Text + Bari Popup di baris kode & Dataset Explorer** |
| Shortcut Dojo | Keyboard Dojo | **Keyboard & Pythonic Idiom Dojo** |
| Broken Sheet Clinic | Broken Query Clinic | **Broken Python Clinic (14 kasus forensik Python/`pandas`)** |
| Pivot Table Studio | Analytics Lab (`GROUP BY`/Window) | **DataFrame Analytics Lab (`pandas` `groupby`/`pivot_table`/window + Live Chart)** |
| Power Query ETL | Visual ETL Lab (CTE chain, Month-2) | **Visual Python ETL Lab (Applied Steps → fungsi Python berantai + Month-2 Refresh)** |
| Office Scripts + VBA Trace + What-If | Engine Lab (Tx · PL/pgSQL · Index/EXPLAIN) | **Engine Lab (Memory Heap `id()` · `sys.settrace` Step-Debugger · Big-O Benchmark & What-If Heatmap)** |
| Formula Playbook (60+) | SQL Playbook (90) | **Python Playbook (90 fungsi/idiom + sandbox live)** |
| Capstone `.xlsx` | Capstone `.sql` | **Capstone `.py` & `.ipynb` (Jupyter Notebook nbformat v4)** |
| Mock Exam seeded | Mock Exam seeded | **Mock Exam seeded (mutasi dataset)** |
| Mobile Smart Formula Deck | Mobile Snippet Deck | **Mobile Python Snippet Deck (incl. `Tab` 4 spasi & simbol Python)** |
| Dexie `barcell_sandbox_v1` | Dexie `barquery_sandbox_v1` | **Dexie `barthon_sandbox_v1`** |
| Tabel Supabase tanpa prefix | Tabel `bq_*` | **Tabel `bt_*` di proyek Supabase terpisah Barthon** |
| Gelar *Cell Rookie → Barcell Architect* | *Row Rookie → Barquery Architect* | ***Script Rookie → Loop Runner → Pythonic Crafter → DataFrame Pro → Pipeline Alchemist → Barthon Architect*** |
