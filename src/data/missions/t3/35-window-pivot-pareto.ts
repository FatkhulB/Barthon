import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedPandasDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t3m35Bundle: CompactMissionBundle = {
  def: {
    id: "t3-35-window-pivot-pareto",
    tier: 3,
    moduleCode: "3.5",
    datasetId: "branch-sales",
    title: "Window Functions, pivot_table & Pareto",
    subtitle: "Gunakan .cumsum(), .rank(method='dense'), .shift(), dan pivot_table secara vektor.",
    brief:
      "Agregasi `df_penjualan_cabang` per `kategori` menjadi `total_omzet` (`sum`). Urutkan berdasarkan `total_omzet` menurun (tie-break `kategori` naik). Tambahkan `peringkat = rank(method='dense', ascending=False)`, `kumulatif = cumsum()`, dan `porsi_pct = (kumulatif / total_omzet.sum() * 100).round(2)`. Reset indeks ke `df_hasil`.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
p = (
    df_penjualan_cabang.groupby("kategori", as_index=False)
    .agg(total_omzet=("omzet", "sum"))
    .sort_values(["total_omzet", "kategori"], ascending=[False, True])
    .reset_index(drop=True)
)
p["peringkat"] = p["total_omzet"].rank(method="dense", ascending=False).astype(int)
p["kumulatif"] = p["total_omzet"].cumsum()
p["porsi_pct"] = (p["kumulatif"] / p["total_omzet"].sum() * 100).round(2)
df_hasil = p`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas", "call:cumsum", "call:rank"],
      forbiddenConstructs: ["usesIterrows"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 4,
    },
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["kategori", "omzet"],
    logicDisplay: "rank(method='dense')  |  cumsum() / sum() * 100 (Kurva Pareto)",
    construct: "rank() + cumsum() Pareto",
    hint1: "Urutkan `total_omzet` dari terbesar ke terkecil sebelum memanggil `.cumsum()`.",
    hint2: "Gunakan `.rank(method='dense', ascending=False).astype(int)` untuk peringkat tanpa celah.",
    hint3: "Struktur: p['kumulatif'] = p['total_omzet'].cumsum(); p['porsi_pct'] = (p['kumulatif'] / p['total_omzet'].sum() * 100).round(2)",
    pitfall: "Memanggil `.cumsum()` sebelum diurutkan menghasilkan kurva Pareto yang salah!",
    usecase: "Analisis Pareto 80/20 untuk menentukan kategori produk paling berkontribusi.",
    deepEquation: "Paretoᵢ = (Σⱼ≤ᵢ omzetⱼ) / (Σ omzet) × 100%",
    deepConcept: "Window function pandas (`.cumsum()`, `.rank()`, `.shift()`, `.rolling()`) menghitung nilai relatif terhadap baris sekitarnya tanpa menyusutkan jumlah baris seperti `.groupby()`.",
    deepBad: "running = 0\nfor _, r in p.iterrows(): running += r['total_omzet']  # lambat!",
    deepGood: 'p["kumulatif"] = p["total_omzet"].cumsum()',
    skillWeights: {
      corePython: 0.1,
      dataCleaning: 0.05,
      pandasAnalytics: 0.65,
      architecturePerformance: 0.1,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["pd.window_cumsum", "pd.rank_dense", "pd.pareto"],
    estimatedMinutes: 7,
    tags: ["Tier 3", "pandas", "Pareto"],
  },
  dasarNote: "Dasar: analisis Pareto dengan `.rank(method='dense')` dan `.cumsum()`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: pivot_table tanggal × kategori.",
      title: "Pivot Table Omzet Tanggal × Kategori",
      subtitle: "Susun matriks ringkasan omzet memakai pd.pivot_table(..., fill_value=0).",
      brief:
        "Buat `pd.pivot_table(df_penjualan_cabang, index='tanggal', columns='kategori', values='omzet', aggfunc='sum', fill_value=0)`. Urutkan indeks naik dan panggil `.reset_index()` ke `df_hasil` (pastikan `columns.name = None`).",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
pt = pd.pivot_table(
    df_penjualan_cabang,
    index="tanggal",
    columns="kategori",
    values="omzet",
    aggfunc="sum",
    fill_value=0,
).sort_index()
pt.columns.name = None
df_hasil = pt.reset_index()`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:pivot_table"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["tanggal", "kategori", "omzet"],
      logicDisplay: 'pd.pivot_table(df, index="tanggal", columns="kategori", values="omzet", aggfunc="sum", fill_value=0)',
      construct: "pd.pivot_table()",
      hint1: "Beri `fill_value=0` agar kombinasi tanggal-kategori tanpa penjualan menjadi 0.",
      hint2: "Bersihkan `pt.columns.name = None` lalu panggil `.reset_index()`.",
      hint3: "Struktur: pt = pd.pivot_table(df, index='tanggal', columns='kategori', values='omzet', aggfunc='sum', fill_value=0)",
      pitfall: "Tanpa `fill_value=0`, sel kosong menjadi `NaN`.",
      usecase: "Tabel matriks penjualan eksekutif seperti PivotTable di spreadsheet.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: perbandingan hari-ke-hari dengan .shift(1).",
      title: "Delta Omzet Harian (.shift(1))",
      subtitle: "Bandingkan omzet setiap tanggal dengan tanggal sebelumnya.",
      brief:
        "Agregasi `total_omzet` per `tanggal`, urutkan `tanggal` naik. Hitung `omzet_lalu = total_omzet.shift(1)` dan `delta = total_omzet - omzet_lalu`. Reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
harian = (
    df_penjualan_cabang.groupby("tanggal", as_index=False)
    .agg(total_omzet=("omzet", "sum"))
    .sort_values("tanggal")
    .reset_index(drop=True)
)
harian["omzet_lalu"] = harian["total_omzet"].shift(1)
harian["delta"] = harian["total_omzet"] - harian["omzet_lalu"]
df_hasil = harian`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:shift"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["tanggal", "omzet"],
      logicDisplay: 'delta = total_omzet - total_omzet.shift(1)',
      construct: "window .shift(1)",
      hint1: "Pastikan data sudah diurutkan berdasarkan `tanggal` sebelum memanggil `.shift(1)`.",
      hint2: "Baris pertama secara wajar memiliki `NaN` untuk `omzet_lalu` dan `delta`.",
      hint3: "Struktur: harian['omzet_lalu'] = harian['total_omzet'].shift(1); harian['delta'] = ...",
      pitfall: "Memanggil `.shift(1)` sebelum `.sort_values('tanggal')` membandingkan tanggal acak.",
      usecase: "Menghitung pertumbuhan DoD (Day-over-Day) atau MoM (Month-over-Month).",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: moving average .rolling(2) dan deteksi outlier mean vs median.",
      title: "Rolling Average & Median vs Mean",
      subtitle: "Hitung moving average 2 baris dan bandingkan mean vs median omzet cabang.",
      brief:
        "Agregasi `total_omzet` per `cabang_id`, urutkan `cabang_id` naik. Tambahkan `ma_2 = total_omzet.rolling(2).mean()` dan `selisih_median = total_omzet - total_omzet.median()`. Simpan ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
c = (
    df_penjualan_cabang.groupby("cabang_id", as_index=False)
    .agg(total_omzet=("omzet", "sum"))
    .sort_values("cabang_id")
    .reset_index(drop=True)
)
c["ma_2"] = c["total_omzet"].rolling(2).mean()
c["selisih_median"] = c["total_omzet"] - c["total_omzet"].median()
df_hasil = c`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:rolling", "call:median"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "omzet"],
      logicDisplay: "rolling(2).mean()  |  total_omzet - median()",
      construct: "window .rolling(2) + .median()",
      hint1: "Urutkan `cabang_id` naik setelah agregasi.",
      hint2: "Gunakan `.rolling(2).mean()` dan `.median()`.",
      hint3: "Struktur: c['ma_2'] = c['total_omzet'].rolling(2).mean(); c['selisih_median'] = ...",
      pitfall: "Saat ada outlier ekstrem, `mean()` ikut melonjak sedangkan `median()` tetap stabil.",
      usecase: "Pemulusan tren deret waktu dan benchmarking terhadap cabang tipikal.",
    },
  ],
  dynamic: {
    note: "Skenario Pareto dinamis ({{seedTag}}) untuk metrik '{{metric}}'.",
    title: "Pareto '{{metric}}' per Kategori (Dinamis #{{seedTag}})",
    brief:
      "Dataset cabang diacak ({{seedTag}}). Bangun tabel Pareto per `kategori` untuk metrik `{{metric}}` dengan kolom `kategori`, `total_nilai`, `peringkat`, `kumulatif`, `porsi_pct`. Simpan ke `df_hasil`.",
    construct: "rank() + cumsum()",
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["kategori", "omzet", "margin"],
    pitfall: "Urutkan menurun berdasarkan `total_nilai` sebelum `.cumsum()`.",
    usecase: "Analisis kontribusi 80/20 dinamis.",
    hint1: "Agregasi `{{metric}}` per `kategori`.",
    hint2: "Hitung `peringkat`, `kumulatif`, dan `porsi_pct` secara vektor.",
    hint3: "Struktur: p['kumulatif'] = p['total_nilai'].cumsum(); p['porsi_pct'] = ...",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m35:${seed}`));
      const metric = ["omzet", "margin"][Math.floor(rng() * 2)];
      return {
        params: { metric },
        datasetOverride: buildMutatedPandasDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
p = (
    df_penjualan_cabang.groupby("kategori", as_index=False)
    .agg(total_nilai=(${JSON.stringify(metric)}, "sum"))
    .sort_values(["total_nilai", "kategori"], ascending=[False, True])
    .reset_index(drop=True)
)
p["peringkat"] = p["total_nilai"].rank(method="dense", ascending=False).astype(int)
p["kumulatif"] = p["total_nilai"].cumsum()
p["porsi_pct"] = (p["kumulatif"] / p["total_nilai"].sum() * 100).round(2)
df_hasil = p`,
        logicDisplay: `Pareto('${metric}')`,
      };
    },
  },
};
