import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedPandasDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t3m31Bundle: CompactMissionBundle = {
  def: {
    id: "t3-31-series-dataframe-loc",
    tier: 3,
    moduleCode: "3.1",
    datasetId: "branch-sales",
    title: "Series, DataFrame, .loc & .iloc",
    subtitle: "Seleksi baris dan kolom secara vektor dengan boolean mask dan .copy() aman.",
    brief:
      "Gunakan `df_penjualan_cabang` dan filter dengan `.loc` untuk baris `kategori == \"Minuman\"` dan `omzet >= 30000000`. Ambil kolom `[\"id\", \"omzet\", \"margin\"]`, panggil `.copy()`, urutkan berdasarkan `id` naik, lalu `.reset_index(drop=True)` ke `df_hasil`. Dilarang memakai `.iterrows()`.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
mask = (df_penjualan_cabang["kategori"] == "Minuman") & (df_penjualan_cabang["omzet"] >= 30000000)
df_hasil = df_penjualan_cabang.loc[mask, ["id", "omzet", "margin"]].copy().sort_values("id").reset_index(drop=True)`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas"],
      forbiddenConstructs: ["usesIterrows"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["id", "kategori", "omzet", "margin"],
    logicDisplay: 'df.loc[(df["kategori"]=="Minuman") & (df["omzet"]>=30e6), ["id","omzet","margin"]].copy()',
    construct: "boolean mask + .loc + .copy()",
    hint1: "Bungkus setiap kondisi filter dengan tanda kurung lalu gabung memakai `&` (bukan `and`).",
    hint2: "Gunakan `.loc[mask, cols].copy().sort_values('id').reset_index(drop=True)` tanpa loop `.iterrows()`.",
    hint3: "Struktur: mask = (df[❬kol1❭] == ...) & (df[❬kol2❭] >= ...); df_hasil = df.loc[mask, [❬cols❭]].copy()",
    pitfall: "Memakai `.iterrows()` lambat dan ditolak D5; memakai `and` pada Series memicu `ValueError`.",
    usecase: "Menyaring transaksi bernilai tinggi dari tabel penjualan ratusan ribu baris.",
    deepEquation: "df.loc[mask, cols].copy()   (vektorisasi C/NumPy, bukan loop Python)",
    deepConcept: "Operator `&` dan `|` bekerja elemen-per-elemen pada `pandas.Series`. Menambahkan `.copy()` setelah `.loc` mencegah peringatan `SettingWithCopyWarning` saat kolom baru ditambahkan.",
    deepBad: "for _, r in df.iterrows(): ...  # sangat lambat di dataset besar!",
    deepGood: "df.loc[(df['kategori'] == 'Minuman') & (df['omzet'] >= 30_000_000), ['id', 'omzet', 'margin']].copy()",
    skillWeights: {
      corePython: 0.15,
      dataCleaning: 0.1,
      pandasAnalytics: 0.55,
      architecturePerformance: 0.1,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["pd.loc_iloc", "pd.boolean_mask", "pd.copy_safe"],
    estimatedMinutes: 6,
    tags: ["Tier 3", "pandas", ".loc"],
  },
  dasarNote: "Dasar: boolean mask dengan `&`, seleksi `.loc`, dan `.copy()` bebas `.iterrows()`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menambah kolom rasio margin vektorisasi dengan .assign().",
      title: "Kolom Turunan Rasio Margin (Vektor)",
      subtitle: "Tambahkan kolom margin_pct tanpa mengubah df_penjualan_cabang asli.",
      brief:
        "Salin `df_penjualan_cabang` ke variabel baru, hitung `margin_pct = (margin / omzet * 100).round(2)`, pilih kolom `[\"id\", \"kategori\", \"margin_pct\"]`, urutkan `id` naik, dan simpan ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df_tmp = df_penjualan_cabang.copy()
df_tmp["margin_pct"] = (df_tmp["margin"] / df_tmp["omzet"] * 100).round(2)
df_hasil = df_tmp[["id", "kategori", "margin_pct"]].sort_values("id").reset_index(drop=True)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["import:pandas"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id", "kategori", "omzet", "margin"],
      logicDisplay: 'df["margin_pct"] = (df["margin"] / df["omzet"] * 100).round(2)',
      construct: "arithmetic Series + .copy()",
      hint1: "Panggil `.copy()` terlebih dahulu agar `df_penjualan_cabang` asli tidak berubah.",
      hint2: "Bagi Series `margin` dengan Series `omzet`, kali 100, lalu `.round(2)`.",
      hint3: "Struktur: df_tmp = df.copy(); df_tmp['margin_pct'] = (df_tmp[❬margin❭] / df_tmp[❬omzet❭] * 100).round(2)",
      pitfall: "Menambah kolom langsung ke `df_penjualan_cabang` merusak input asli (D3).",
      usecase: "Menghitung KPI profitabilitas per transaksi secara massal.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: top-3 transaksi memakai .sort_values() dan .iloc.",
      title: "Top-3 Transaksi Terbesar (.iloc)",
      subtitle: "Urutkan omzet tertinggi ke terendah lalu ambil 3 baris pertama dengan .iloc[:3].",
      brief:
        "Urutkan `df_penjualan_cabang` berdasarkan `omzet` menurun (tie-break `id` naik), ambil 3 baris pertama memakai `.iloc[:3]`, pilih kolom `[\"id\", \"cabang_id\", \"omzet\"]`, dan `.reset_index(drop=True)` ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df_hasil = (
    df_penjualan_cabang.sort_values(["omzet", "id"], ascending=[False, True])
    .iloc[:3][["id", "cabang_id", "omzet"]]
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id", "cabang_id", "omzet"],
      logicDisplay: 'df.sort_values(["omzet","id"], ascending=[False,True]).iloc[:3]',
      construct: ".sort_values() + .iloc[:3]",
      hint1: "Sertakan tie-break `id` naik saat mengurutkan `omzet` turun.",
      hint2: "Gunakan `.iloc[:3]` untuk mengambil 3 posisi baris teratas lalu `.reset_index(drop=True)`.",
      hint3: "Struktur: df.sort_values([❬kol1❭, ❬kol2❭], ascending=[False, True]).iloc[:3][[❬cols❭]]",
      pitfall: "`.loc[:3]` bersifat inklusif pada label indeks sehingga bisa mengembalikan 4 baris!",
      usecase: "Mengambil daftar transaksi terbesar untuk laporan harian direksi.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: filter multi-kondisi dengan .isin() dan .loc.",
      title: "Filter Kategori .isin() & Target Cabang",
      subtitle: "Gunakan .isin() untuk memilih beberapa kategori sekaligus secara vektor.",
      brief:
        "Filter `df_penjualan_cabang` di mana `kategori` termasuk `[\"Minuman\", \"Snack\"]` dan `margin >= 10000000`. Ambil kolom `[\"id\", \"tanggal\", \"kategori\", \"margin\"]`, urutkan `id` naik, dan reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
mask = df_penjualan_cabang["kategori"].isin(["Minuman", "Snack"]) & (df_penjualan_cabang["margin"] >= 10000000)
df_hasil = (
    df_penjualan_cabang.loc[mask, ["id", "tanggal", "kategori", "margin"]]
    .copy()
    .sort_values("id")
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:isin"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id", "tanggal", "kategori", "margin"],
      logicDisplay: 'df["kategori"].isin(["Minuman","Snack"]) & (df["margin"] >= 10e6)',
      construct: ".isin() + .loc + .copy()",
      hint1: "Pakai `.isin(['Minuman', 'Snack'])` alih-alih rantai `|` yang panjang.",
      hint2: "Jangan lupa tanda kurung di sekitar perbandingan `df['margin'] >= 10000000`.",
      hint3: "Struktur: mask = df['kategori'].isin([...]) & (df['margin'] >= ❬batas❭); df.loc[mask, [❬cols❭]]",
      pitfall: "Tanpa `.sort_values('id')`, hasil gagal pada seed `shuffle_order`.",
      usecase: "Segmentasi multi-kategori untuk analisis kampanye promosi.",
    },
  ],
  dynamic: {
    note: "Skenario pandas dinamis ({{seedTag}}) dengan batas omzet Rp {{batas}}.",
    title: "Filter Minuman omzet >= {{batas}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset cabang diacak ({{seedTag}}). Filter `df_penjualan_cabang` untuk `kategori == \"Minuman\"` dan `omzet >= {{batas}}`, kolom `[\"id\", \"omzet\", \"margin\"]`, urut `id` naik, reset indeks ke `df_hasil`.",
    construct: "boolean mask + .loc",
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["id", "kategori", "omzet", "margin"],
    pitfall: "Gunakan ambang `{{batas}}` dan hindari `.iterrows()`.",
    usecase: "Filter laporan penjualan dinamis.",
    hint1: "Gunakan boolean mask vektor dengan `&`.",
    hint2: "Pakai ambang `omzet >= {{batas}}`.",
    hint3: "Struktur: mask = (df['kategori'] == 'Minuman') & (df['omzet'] >= {{batas}}); df.loc[mask, ...]",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m31:${seed}`));
      const batas = [25000000, 30000000, 35000000][Math.floor(rng() * 3)];
      return {
        params: { batas },
        datasetOverride: buildMutatedPandasDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
mask = (df_penjualan_cabang["kategori"] == "Minuman") & (df_penjualan_cabang["omzet"] >= ${batas})
df_hasil = df_penjualan_cabang.loc[mask, ["id", "omzet", "margin"]].copy().sort_values("id").reset_index(drop=True)`,
        logicDisplay: `omzet >= ${batas}`,
      };
    },
  },
};
