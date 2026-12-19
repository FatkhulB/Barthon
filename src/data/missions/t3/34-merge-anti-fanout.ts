import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedPandasDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t3m34Bundle: CompactMissionBundle = {
  def: {
    id: "t3-34-merge-anti-fanout",
    tier: 3,
    moduleCode: "3.4",
    datasetId: "branch-sales",
    title: "Relational pd.merge & Anti Fan-Out",
    subtitle: "Pre-agregasi sebelum merge dan kunci kardinalitas dengan validate='many_to_one'.",
    brief:
      "Pre-agregasi `df_penjualan_cabang` per `cabang_id` menjadi `total_omzet` (`sum`). Lakukan `pd.merge` dengan `df_cabang` memakai `how=\"left\"` dan `validate=\"one_to_one\"` (`df_cabang['id']` ↔ `cabang_id`). Isi omzet cabang tanpa transaksi dengan `0`, pilih kolom `[\"nama_cabang\", \"total_omzet\"]`, urutkan `nama_cabang` naik ke `df_hasil`.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
agg_cabang = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_omzet=("omzet", "sum"))
merged = df_cabang.merge(
    agg_cabang,
    left_on="id",
    right_on="cabang_id",
    how="left",
    validate="one_to_one",
)
merged["total_omzet"] = merged["total_omzet"].fillna(0)
df_hasil = merged[["nama_cabang", "total_omzet"]].sort_values("nama_cabang").reset_index(drop=True)`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas", "call:groupby", "call:merge"],
      forbiddenConstructs: ["usesIterrows"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["fanout", "shuffle_order"],
      targetAttempts: 4,
    },
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["cabang_id", "omzet"],
    logicDisplay: 'agg_cabang = groupby("cabang_id")  →  df_cabang.merge(agg, how="left", validate="one_to_one")',
    construct: "pre-agg + pd.merge(validate=...)",
    hint1: "Pre-agregasi dulu `df_penjualan_cabang` per `cabang_id` sebelum memanggil `.merge()`.",
    hint2: "Gunakan `how='left'` dari `df_cabang` dan `validate='one_to_one'` agar kebal duplikasi fan-out.",
    hint3: "Struktur: agg = df_penjualan_cabang.groupby('cabang_id', as_index=False)...; df_cabang.merge(agg, ..., how='left', validate='one_to_one')",
    pitfall: "Merge mentah 1:N:M menggandakan angka omzet diam-diam tanpa error!",
    usecase: "Menggabungkan master cabang dengan fakta penjualan multi-transaksi secara akurat.",
    deepEquation: 'Fakta (N) → GroupBy(FK) (1)  ⋈  Master (1)   [validate="one_to_one"]',
    deepConcept: "Parameter `validate=` pada `pd.merge` bertindak sebagai kontrak integritas relasional: bila kunci duplikat muncul tak terduga (fan-out), pandas langsung menolak dengan `MergeError` alih-alih merusak angka.",
    deepBad: 'df_penjualan_cabang.merge(df_cabang, left_on="cabang_id", right_on="id")  # baris terduplikasi!',
    deepGood: 'agg = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_omzet=("omzet","sum"))\ndf_cabang.merge(agg, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")',
    skillWeights: {
      corePython: 0.1,
      dataCleaning: 0.1,
      pandasAnalytics: 0.55,
      architecturePerformance: 0.15,
      speedShortcuts: 0.0,
      automationEtl: 0.1,
    },
    conceptKeys: ["pd.merge_validate", "pd.anti_fanout", "pd.pre_aggregation"],
    estimatedMinutes: 7,
    tags: ["Tier 3", "pandas", "Merge"],
  },
  dasarNote: "Dasar: pre-agregasi sebelum merge dengan `validate='one_to_one'`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: merge many_to_one untuk menempelkan nama wilayah ke cabang.",
      title: "Enrichment Wilayah → Cabang (many_to_one)",
      subtitle: "Gabungkan df_cabang dengan df_wilayah memakai validate='many_to_one'.",
      brief:
        "Gabungkan `df_cabang` (kiri) dengan `df_wilayah` (kanan) pada `wilayah_id == id` memakai `how=\"inner\"` dan `validate=\"many_to_one\"`. Pilih kolom `[\"kode_cabang\", \"nama_wilayah\"]`, urutkan `kode_cabang` naik ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
merged = df_cabang.merge(
    df_wilayah,
    left_on="wilayah_id",
    right_on="id",
    how="inner",
    validate="many_to_one",
    suffixes=("", "_wil"),
)
df_hasil = merged[["kode_cabang", "nama_wilayah"]].sort_values("kode_cabang").reset_index(drop=True)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:merge"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_cabang",
      targetColumns: ["wilayah_id", "kode_cabang"],
      logicDisplay: 'df_cabang.merge(df_wilayah, validate="many_to_one")',
      construct: "pd.merge(validate='many_to_one')",
      hint1: "Beri `validate='many_to_one'` karena banyak cabang boleh berada di satu wilayah.",
      hint2: "Gunakan `suffixes=('', '_wil')` bila kedua DataFrame sama-sama punya kolom `id`.",
      hint3: "Struktur: df_cabang.merge(df_wilayah, left_on='wilayah_id', right_on='id', validate='many_to_one')",
      pitfall: "Tanpa `suffixes`, kolom `id` berubah menjadi `id_x` dan `id_y`.",
      usecase: "Memperkaya tabel dimensi cabang dengan nama region.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: join 3 tabel (penjualan → cabang → wilayah) setelah pre-agregasi.",
      title: "Omzet Total per Wilayah (Join 3 Tabel)",
      subtitle: "Rangkai pre-agregasi cabang dengan master cabang dan wilayah.",
      brief:
        "Hitung `total_omzet` per `cabang_id` dari `df_penjualan_cabang`, gabungkan ke `df_cabang` lalu ke `df_wilayah` (gunakan `validate`). Agregasi ulang menjadi `total_omzet` per `nama_wilayah`, urutkan `nama_wilayah` naik ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
agg_c = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(omzet=("omzet", "sum"))
c_wil = df_cabang.merge(df_wilayah, left_on="wilayah_id", right_on="id", suffixes=("", "_wil"), validate="many_to_one")
joined = c_wil.merge(agg_c, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")
joined["omzet"] = joined["omzet"].fillna(0)
df_hasil = (
    joined.groupby("nama_wilayah", as_index=False)
    .agg(total_omzet=("omzet", "sum"))
    .sort_values("nama_wilayah")
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:merge"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "omzet"],
      logicDisplay: "penjualan → agg(cabang) ⋈ cabang ⋈ wilayah → agg(wilayah)",
      construct: "3-table star join + validate",
      hint1: "Lakukan merge `df_cabang` ↔ `df_wilayah` dengan `validate='many_to_one'`.",
      hint2: "Gabungkan hasil pre-agregasi cabang, isi null dengan 0, lalu `groupby('nama_wilayah')`.",
      hint3: "Struktur: c_wil = df_cabang.merge(df_wilayah, ...); joined = c_wil.merge(agg_c, ...); joined.groupby('nama_wilayah')...",
      pitfall: "Menggabungkan semua baris mentah dulu sebelum agregasi memicu lonjakan memori.",
      usecase: "Laporan penjualan regional tingkat direksi.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: pencapaian target cabang (actual vs target_bulanan).",
      title: "Actual vs Target Bulanan per Cabang",
      subtitle: "Hitung selisih dan persen pencapaian target setelah merge anti fan-out.",
      brief:
        "Pre-agregasi `omzet` per `cabang_id`, merge left `one_to_one` ke `df_cabang`. Hitung `pencapaian_pct = (total_omzet / target_bulanan * 100).round(2)`. Pilih `[\"kode_cabang\", \"total_omzet\", \"target_bulanan\", \"pencapaian_pct\"]`, urutkan `pencapaian_pct` turun (tie-break `kode_cabang` naik) ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
agg_c = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_omzet=("omzet", "sum"))
m = df_cabang.merge(agg_c, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")
m["total_omzet"] = m["total_omzet"].fillna(0)
m["pencapaian_pct"] = (m["total_omzet"] / m["target_bulanan"] * 100).round(2)
df_hasil = (
    m[["kode_cabang", "total_omzet", "target_bulanan", "pencapaian_pct"]]
    .sort_values(["pencapaian_pct", "kode_cabang"], ascending=[False, True])
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:merge"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "omzet"],
      logicDisplay: "pencapaian_pct = round(total_omzet / target_bulanan * 100, 2)",
      construct: "merge anti fan-out + Target vs Actual",
      hint1: "Pastikan `total_omzet` di-`fillna(0)` sebelum dibagi `target_bulanan`.",
      hint2: "Urutkan `['pencapaian_pct', 'kode_cabang']` dengan `ascending=[False, True]`.",
      hint3: "Struktur: m['pencapaian_pct'] = (m['total_omzet'] / m['target_bulanan'] * 100).round(2)",
      pitfall: "Membagi `target_bulanan` setelah join mentah menghasilkan persentase salah akibat duplikasi.",
      usecase: "Evaluasi KPI pencapaian target sales per cabang.",
    },
  ],
  dynamic: {
    note: "Skenario merge dinamis ({{seedTag}}) dengan metrik '{{metric}}'.",
    title: "Merge Anti Fan-Out '{{metric}}' (Dinamis #{{seedTag}})",
    brief:
      "Dataset cabang diacak ({{seedTag}}). Pre-agregasi `{{metric}}` per `cabang_id` dari `df_penjualan_cabang`, merge left `one_to_one` ke `df_cabang`, isi null dengan 0, tampilkan `[\"nama_cabang\", \"total_nilai\"]` urut `nama_cabang` naik ke `df_hasil`.",
    construct: "pre-agg + pd.merge(validate='one_to_one')",
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["cabang_id", "omzet", "margin"],
    pitfall: "Agregasikan kolom `'{{metric}}'` dan gunakan `validate='one_to_one'`.",
    usecase: "Merge aman antara fakta dan dimensi cabang.",
    hint1: "Gunakan `groupby('cabang_id', as_index=False).agg(total_nilai=('{{metric}}', 'sum'))`.",
    hint2: "Lakukan `df_cabang.merge(..., how='left', validate='one_to_one')`.",
    hint3: "Struktur: agg = ...; m = df_cabang.merge(agg, left_on='id', right_on='cabang_id', how='left', validate='one_to_one')",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m34:${seed}`));
      const metric = ["omzet", "margin"][Math.floor(rng() * 2)];
      return {
        params: { metric },
        datasetOverride: buildMutatedPandasDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
agg_c = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_nilai=(${JSON.stringify(metric)}, "sum"))
merged = df_cabang.merge(
    agg_c,
    left_on="id",
    right_on="cabang_id",
    how="left",
    validate="one_to_one",
)
merged["total_nilai"] = merged["total_nilai"].fillna(0)
df_hasil = merged[["nama_cabang", "total_nilai"]].sort_values("nama_cabang").reset_index(drop=True)`,
        logicDisplay: `agg('${metric}') + merge(validate='one_to_one')`,
      };
    },
  },
};
