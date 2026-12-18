/**
 * Indonesian UI, Tier metadata, and shared pedagogical labels keyed by stable IDs.
 */
export const UI_COPY: Record<string, string> = {
  // Brand & Shell
  "app.brand": "Barthon",
  "app.tagline": "Laboratorium Bootcamp Python (CPython 3.12+ & pandas) Interaktif",

  // Tiers 0..5
  "tier.0.title": "Tier 0 — Python Dari Nol Mutlak",
  "tier.0.tagline":
    "Variabel & tipe dasar, prioritas operator PEMDAS (/ vs // & %), f-string Rupiah, percabangan if/elif/else, serta loop for pertama.",
  "tier.1.title": "Tier 1 — Struktur Data & Muscle Memory",
  "tier.1.tagline":
    "Jebakan float & Decimal PPN 11%, is None & truthiness, list slicing, dict lookup O(1), tuple/set, serta fungsi def + PEP-484.",
  "tier.2.title": "Tier 2 — Pythonic Idioms, Text Cleaning, Tanggal & CSV/JSON",
  "tier.2.tagline":
    "Comprehension/enumerate/zip, pembersihan teks forensik, regex re, datetime bisnis, try/except spesifik, dan rekonsiliasi hash join O(1).",
  "tier.3.title": "Tier 3 — Data Analytics & Executive Reporting dengan pandas",
  "tier.3.tagline":
    "Series/DataFrame .loc/.iloc, pembersihan missing value & .str/.dt, groupby .agg(), pd.merge anti fan-out, window functions & Pareto.",
  "tier.4.title": "Tier 4 — Modern Python, Functional Pipelines & ETL",
  "tier.4.tagline":
    "Generator yield & itertools, functools, @dataclass terketik, melt/explode/json_normalize, rekursi hirarki, dan pipeline ETL POS.",
  "tier.5.title": "Tier 5 — Professional: Architecture, Finance, Memory & Performance",
  "tier.5.tagline":
    "OOP & Protocol, KPR/NPV/IRR berbasis Decimal, matriks sensitivitas numpy 2D, heap aliasing, optimasi Big-O, dan kontrak defensif.",

  // Studio Modes & Controls
  "studio.mode.tutorial": "Mode Tutorial",
  "studio.mode.challenge": "Mode Challenge",
  "studio.run": "Jalankan Kode",
  "studio.grade": "Periksa Jawaban",
  "studio.xray": "Execution X-Ray",
  "studio.format": "Format & Style PEP-484",
  "studio.hint": "Minta Petunjuk Sensei",
  "studio.reset": "Reset Sandbox",
  "studio.postCompletion.prompt": "Lanjut materi berikutnya, atau latihan lagi?",
  "studio.postCompletion.nextMission": "Lanjut Misi Berikutnya",
  "studio.postCompletion.morePractice": "Latihan Variasi / Kompleks",
  "studio.postCompletion.dynamic": "Buat Soal Acak Baru",

  // Branch Difficulty Labels
  "branch.label.Dasar": "Dasar",
  "branch.label.Variasi": "Variasi",
  "branch.label.Kompleks": "Kompleks",
  "branch.label.Mastery": "Mastery",
  "branch.label.Dinamis": "Dinamis (Seeded)",

  // Shared Pedagogical Labels
  "lesson.tab.concept": "Materi & Logika",
  "lesson.tab.syntax": "Bedah Sintaks Python",
  "lesson.tab.why": "Kenapa Pakai Ini?",
  "lesson.badWay.prefix": "Cara Salah / Rapuh",
  "lesson.goodWay.prefix": "Cara Profesional",
};
