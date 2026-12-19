import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedPandasDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t3m32Bundle: CompactMissionBundle = {
  def: {
    id: "t3-32-missing-values-str-dt",
    tier: 3,
    moduleCode: "3.2",
    datasetId: "branch-sales",
    title: "Missing Values (isna/fillna) & Accessor .str/.dt",
    subtitle: "Bersihkan nilai kosong dan teks kotor secara vektor memakai .fillna() dan .str.strip().",
    brief:
      "Salin `df_penjualan_cabang`. Buat kolom `catatan_bersih` dengan `.fillna(\"Tanpa Catatan\").astype(str).str.strip()`. Ambil kolom `[\"id\", \"catatan_bersih\"]`, urutkan `id` naik, lalu `.reset_index(drop=True)` ke `df_hasil`.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
df = df_penjualan_cabang.copy()
df["catatan_bersih"] = df["catatan"].fillna("Tanpa Catatan").astype(str).str.strip()
df_hasil = df[["id", "catatan_bersih"]].sort_values("id").reset_index(drop=True)`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas", "call:fillna"],
      forbiddenConstructs: ["usesIterrows", "hasNanEquality"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["none_nan", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["id", "catatan"],
    logicDisplay: 'df["catatan"].fillna("Tanpa Catatan").astype(str).str.strip()',
    construct: ".fillna() + .str.strip()",
    hint1: "Jangan membandingkan `x == float('nan')`; gunakan `.fillna()` atau `.isna()`.",
    hint2: "Rangkai `.fillna('Tanpa Catatan').astype(str).str.strip()` pada kolom `catatan`.",
    hint3: "Struktur: df['catatan_bersih'] = df['catatan'].fillna(❬label❭).astype(str).str.strip()",
    pitfall: "Di IEEE-754 dan pandas, `NaN == NaN` selalu bernilai `False`!",
    usecase: "Pembersihan kolom catatan dan label kosong sebelum masuk dashboard BI.",
    deepEquation: "NaN == NaN → False   |   pd.isna(x) / .fillna() → Benar & Vektor",
    deepConcept: "Pandas menyediakan `.isna()`, `.fillna()`, serta accessor `.str` dan `.dt` agar transformasi teks dan tanggal berjalan vektor tanpa `.apply(lambda ...)` atau perbandingan `== nan`.",
    deepBad: 'df["catatan"].apply(lambda x: "Tanpa Catatan" if x == float("nan") else x)',
    deepGood: 'df["catatan"].fillna("Tanpa Catatan").astype(str).str.strip()',
    skillWeights: {
      corePython: 0.1,
      dataCleaning: 0.45,
      pandasAnalytics: 0.35,
      architecturePerformance: 0.05,
      speedShortcuts: 0.0,
      automationEtl: 0.05,
    },
    conceptKeys: ["pd.fillna_isna", "pd.str_accessor", "pd.dt_accessor"],
    estimatedMinutes: 6,
    tags: ["Tier 3", "pandas", "Cleaning"],
  },
  dasarNote: "Dasar: `.fillna()` + `.str.strip()` tanpa `== float('nan')`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: ekstraksi bulan periode memakai .dt.to_period('M').",
      title: "Ekstraksi Periode Bulan (.dt)",
      subtitle: "Konversi kolom tanggal string menjadi datetime lalu ambil periode YYYY-MM.",
      brief:
        "Salin `df_penjualan_cabang`. Konversi `tanggal` dengan `pd.to_datetime(...)` dan buat kolom `bulan` berformat string `YYYY-MM` memakai `.dt.strftime(\"%Y-%m\")`. Ambil `[\"id\", \"bulan\"]`, urutkan `id`, reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df = df_penjualan_cabang.copy()
df["bulan"] = pd.to_datetime(df["tanggal"]).dt.strftime("%Y-%m")
df_hasil = df[["id", "bulan"]].sort_values("id").reset_index(drop=True)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:to_datetime"],
        forbiddenConstructs: ["usesIterrows", "hasNanEquality"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id", "tanggal"],
      logicDisplay: 'pd.to_datetime(df["tanggal"]).dt.strftime("%Y-%m")',
      construct: "pd.to_datetime + .dt.strftime",
      hint1: "Ubah string tanggal menjadi datetime memakai `pd.to_datetime()`.",
      hint2: "Gunakan accessor `.dt.strftime('%Y-%m')` untuk mengambil string bulan.",
      hint3: "Struktur: df['bulan'] = pd.to_datetime(df[❬tanggal❭]).dt.strftime('%Y-%m')",
      pitfall: "Mengakses `.dt` langsung pada kolom string memicu `AttributeError`.",
      usecase: "Pengelompokan tren penjualan bulanan otomatis.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: pd.to_numeric(..., errors='coerce') untuk membersihkan angka kotor.",
      title: "Koersi Angka Kotor (pd.to_numeric)",
      subtitle: "Konversi kolom string campuran angka/teks menjadi float aman lalu isi NaN dengan 0.",
      brief:
        "Buat DataFrame `df_kotor = pd.DataFrame({\"kode\": [\"A\", \"B\", \"C\", \"D\"], \"nilai_raw\": [\"100\", \"250\", \"ERROR\", None]})`. Ubah `nilai_raw` dengan `pd.to_numeric(..., errors=\"coerce\").fillna(0)` ke kolom `nilai_bersih` dan simpan `df_kotor` ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_kotor = pd.DataFrame({"kode": ["A", "B", "C", "D"], "nilai_raw": ["100", "250", "ERROR", None]})\ndf_hasil = None`,
      refCode: `import pandas as pd
df_kotor = pd.DataFrame({"kode": ["A", "B", "C", "D"], "nilai_raw": ["100", "250", "ERROR", None]})
df_kotor["nilai_bersih"] = pd.to_numeric(df_kotor["nilai_raw"], errors="coerce").fillna(0)
df_hasil = df_kotor`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:to_numeric", "call:fillna"],
        forbiddenConstructs: ["usesIterrows", "hasNanEquality"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id"],
      logicDisplay: 'pd.to_numeric(s, errors="coerce").fillna(0)',
      construct: "pd.to_numeric(errors='coerce')",
      hint1: "Pakai `errors='coerce'` agar teks `'ERROR'` berubah menjadi `NaN`, bukan crash.",
      hint2: "Rangkai `.fillna(0)` setelah `pd.to_numeric(...)`.",
      hint3: "Struktur: df['nilai_bersih'] = pd.to_numeric(df[❬kolom❭], errors='coerce').fillna(0)",
      pitfall: "Memakai `.astype(float)` langsung akan crash pada nilai `'ERROR'`.",
      usecase: "Membersihkan kolom nominal kotor hasil ekspor sistem lama.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: normalisasi string + indikator boolean isna().",
      title: "Audit Baris Catatan Kosong (.isna & .str.upper)",
      subtitle: "Tandai baris tanpa catatan dan seragamkan kategori menjadi huruf besar.",
      brief:
        "Salin `df_penjualan_cabang`. Tambahkan `kategori_norm = kategori.str.strip().str.upper()` dan `catatan_kosong = catatan.isna()`. Ambil kolom `[\"id\", \"kategori_norm\", \"catatan_kosong\"]`, urutkan `id`, reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df = df_penjualan_cabang.copy()
df["kategori_norm"] = df["kategori"].astype(str).str.strip().str.upper()
df["catatan_kosong"] = df["catatan"].isna()
df_hasil = df[["id", "kategori_norm", "catatan_kosong"]].sort_values("id").reset_index(drop=True)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:isna"],
        forbiddenConstructs: ["usesIterrows", "hasNanEquality"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["none_nan", "dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id", "kategori", "catatan"],
      logicDisplay: 'df["catatan"].isna()  |  df["kategori"].str.strip().str.upper()',
      construct: ".isna() + .str.strip().str.upper()",
      hint1: "Gunakan `.isna()` (bukan `== None` atau `== float('nan')`).",
      hint2: "Normalisasi `kategori` dengan `.astype(str).str.strip().str.upper()`.",
      hint3: "Struktur: df['catatan_kosong'] = df['catatan'].isna(); df['kategori_norm'] = ...",
      pitfall: "Tanpa `.str.strip().str.upper()`, seed `dirty_text` akan gagal.",
      usecase: "Laporan kualitas data otomatis sebelum proses ETL harian.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) mengisi catatan kosong dengan '{{label}}'.",
    title: "Fillna Label '{{label}}' (Dinamis #{{seedTag}})",
    brief:
      "Dataset cabang diacak ({{seedTag}}). Isi `catatan` kosong dengan `\"{{label}}\"` lalu `.str.strip()`, ambil `[\"id\", \"catatan_bersih\"]`, urut `id`, reset indeks ke `df_hasil`.",
    construct: ".fillna() + .str.strip()",
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["id", "catatan"],
    pitfall: "Gunakan label `'{{label}}'` dan jangan pakai `== float('nan')`.",
    usecase: "Standarisasi label null pada laporan eksekutif.",
    hint1: "Salin DataFrame dulu dengan `.copy()`.",
    hint2: "Rangkai `.fillna('{{label}}').astype(str).str.strip()`.",
    hint3: "Struktur: df['catatan_bersih'] = df['catatan'].fillna('{{label}}').astype(str).str.strip()",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m32:${seed}`));
      const label = ["Tanpa Catatan", "N/A", "-"][Math.floor(rng() * 3)];
      return {
        params: { label },
        datasetOverride: buildMutatedPandasDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
df = df_penjualan_cabang.copy()
df["catatan_bersih"] = df["catatan"].fillna(${JSON.stringify(label)}).astype(str).str.strip()
df_hasil = df[["id", "catatan_bersih"]].sort_values("id").reset_index(drop=True)`,
        logicDisplay: `fillna('${label}')`,
      };
    },
  },
};
