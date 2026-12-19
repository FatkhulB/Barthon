import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedPandasDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t3m33Bundle: CompactMissionBundle = {
  def: {
    id: "t3-33-groupby-named-agg",
    tier: 3,
    moduleCode: "3.3",
    datasetId: "branch-sales",
    title: "groupby & Named Aggregation (.agg())",
    subtitle: "Ringkas omzet, margin, dan jumlah transaksi per kategori memakai Named Aggregation.",
    brief:
      "Kelompokkan `df_penjualan_cabang` per `kategori` (dengan `dropna=False`). Gunakan `.agg()` bernama untuk menghitung `total_omzet = (\"omzet\", \"sum\")`, `rata_margin = (\"margin\", \"mean\")`, dan `jumlah_tx = (\"id\", \"count\")`. Panggil `.reset_index()`, urutkan `kategori` naik (na_position='last'), simpan ke `df_hasil`.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
df_hasil = (
    df_penjualan_cabang.groupby("kategori", dropna=False, as_index=False)
    .agg(
        total_omzet=("omzet", "sum"),
        rata_margin=("margin", "mean"),
        jumlah_tx=("id", "count"),
    )
    .sort_values("kategori", na_position="last")
    .reset_index(drop=True)
)`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas", "call:groupby", "call:agg"],
      forbiddenConstructs: ["usesIterrows"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["kategori", "omzet", "margin", "id"],
    logicDisplay: '.groupby("kategori", dropna=False).agg(total_omzet=("omzet","sum"), ...)',
    construct: "groupby + named .agg()",
    hint1: "Gunakan `dropna=False` dan `as_index=False` pada `.groupby()`.",
    hint2: "Pakai named aggregation `nama_kolom=('sumber', 'fungsi')` di dalam `.agg()`.",
    hint3: "Struktur: df.groupby('kategori', dropna=False, as_index=False).agg(total_omzet=('omzet', 'sum'), ...)",
    pitfall: "Secara default `groupby` membuang grup `NaN` (`dropna=True`) sehingga nilai kosong hilang diam-diam!",
    usecase: "Tabel ringkasan omzet dan rata-rata margin per kategori untuk laporan bulanan.",
    deepEquation: 'df.groupby(k, dropna=False).agg(col_baru=("col_lama", "sum"|"mean"|"count"|"nunique"))',
    deepConcept: "Named aggregation di pandas menghasilkan DataFrame datar tanpa MultiIndex yang membingungkan. Opsi `dropna=False` memastikan baris berkategori kosong tetap teraudit.",
    deepBad: 'df.groupby("kategori").agg({"omzet": ["sum", "mean"]})  # MultiIndex rumit',
    deepGood: 'df.groupby("kategori", dropna=False, as_index=False).agg(total_omzet=("omzet", "sum"))',
    skillWeights: {
      corePython: 0.1,
      dataCleaning: 0.1,
      pandasAnalytics: 0.65,
      architecturePerformance: 0.05,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["pd.groupby_agg", "pd.named_aggregation", "pd.dropna_false"],
    estimatedMinutes: 6,
    tags: ["Tier 3", "pandas", "groupby"],
  },
  dasarNote: "Dasar: `.groupby(..., dropna=False)` dengan named aggregation `.agg()`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: agregasi per cabang dengan nunique kategori.",
      title: "Ringkasan Performa per cabang_id (nunique)",
      subtitle: "Hitung total omzet dan keragaman kategori unik per cabang.",
      brief:
        "Kelompokkan `df_penjualan_cabang` per `cabang_id` (`as_index=False`), hitung `total_omzet = (\"omzet\", \"sum\")` dan `kategori_unik = (\"kategori\", \"nunique\")`. Urutkan `cabang_id` naik dan reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df_hasil = (
    df_penjualan_cabang.groupby("cabang_id", as_index=False)
    .agg(
        total_omzet=("omzet", "sum"),
        kategori_unik=("kategori", "nunique"),
    )
    .sort_values("cabang_id")
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:agg"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "omzet", "kategori"],
      logicDisplay: '.groupby("cabang_id").agg(kategori_unik=("kategori","nunique"))',
      construct: "groupby + nunique",
      hint1: "Pakai fungsi agregat `'nunique'` untuk menghitung jumlah kategori berbeda.",
      hint2: "Gunakan `as_index=False` dan urutkan `cabang_id` naik.",
      hint3: "Struktur: df.groupby('cabang_id', as_index=False).agg(total_omzet=..., kategori_unik=('kategori', 'nunique'))",
      pitfall: "Memakai `'count'` menghitung jumlah baris, bukan kategori unik.",
      usecase: "Mengukur variasi portofolio produk yang laku di tiap cabang.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: membedakan size() vs count() saat ada nilai null pada catatan.",
      title: "Audit Kelengkapan Catatan (size vs count)",
      subtitle: "Bandingkan total baris (size) dengan jumlah catatan non-null (count) per cabang.",
      brief:
        "Kelompokkan `df_penjualan_cabang` per `cabang_id` (`as_index=False`). Hitung `total_baris = (\"catatan\", \"size\")` dan `catatan_terisi = (\"catatan\", \"count\")`. Tambahkan kolom `persen_terisi = (catatan_terisi / total_baris * 100).round(2)`, urutkan `cabang_id` naik ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
g = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(
    total_baris=("catatan", "size"),
    catatan_terisi=("catatan", "count"),
)
g["persen_terisi"] = (g["catatan_terisi"] / g["total_baris"] * 100).round(2)
df_hasil = g.sort_values("cabang_id").reset_index(drop=True)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:agg"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["none_nan", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "catatan"],
      logicDisplay: 'size (semua baris)  vs  count (non-null)',
      construct: "groupby size vs count",
      hint1: "`'size'` menghitung seluruh baris termasuk null, sedangkan `'count'` melewati null.",
      hint2: "Hitung `persen_terisi` dari rasio `catatan_terisi / total_baris * 100`.",
      hint3: "Struktur: .agg(total_baris=('catatan', 'size'), catatan_terisi=('catatan', 'count'))",
      pitfall: "Menukar `'size'` dengan `'count'` selalu menghasilkan 100% terisi!",
      usecase: "Memantau kepatuhan kasir mengisi catatan transaksi.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: agregasi multi-kolom (tanggal + kategori) dengan margin_total.",
      title: "Ringkasan Harian × Kategori",
      subtitle: "Kelompokkan berdasarkan dua kunci dan hitung total omzet serta laba.",
      brief:
        "Kelompokkan `df_penjualan_cabang` per `[\"tanggal\", \"kategori\"]` (`as_index=False`), hitung `total_omzet = (\"omzet\", \"sum\")` dan `total_margin = (\"margin\", \"sum\")`. Urutkan `[\"tanggal\", \"kategori\"]` naik dan reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df_hasil = (
    df_penjualan_cabang.groupby(["tanggal", "kategori"], as_index=False)
    .agg(
        total_omzet=("omzet", "sum"),
        total_margin=("margin", "sum"),
    )
    .sort_values(["tanggal", "kategori"])
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:agg"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["tanggal", "kategori", "omzet", "margin"],
      logicDisplay: '.groupby(["tanggal","kategori"]).agg(...)',
      construct: "multi-key groupby + named agg",
      hint1: "Kirim list `['tanggal', 'kategori']` ke `.groupby()`.",
      hint2: "Urutkan berdasarkan kedua kolom agar tahan terhadap `shuffle_order`.",
      hint3: "Struktur: df.groupby(['tanggal', 'kategori'], as_index=False).agg(...).sort_values(['tanggal', 'kategori'])",
      pitfall: "Lupa `.reset_index(drop=True)` setelah `.sort_values()` menyebabkan indeks melompat.",
      usecase: "Basis tabel tren harian per lini produk.",
    },
  ],
  dynamic: {
    note: "Skenario groupby dinamis ({{seedTag}}) mengelompokkan per '{{groupCol}}'.",
    title: "GroupBy per {{groupCol}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset cabang diacak ({{seedTag}}). Kelompokkan `df_penjualan_cabang` per `{{groupCol}}` (`as_index=False`, `dropna=False`), hitung `total_omzet = (\"omzet\", \"sum\")` dan `jumlah_tx = (\"id\", \"count\")`, urutkan `{{groupCol}}` naik ke `df_hasil`.",
    construct: "groupby + named .agg()",
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["omzet", "id"],
    pitfall: "Kelompokkan dan urutkan berdasarkan kolom `'{{groupCol}}'`.",
    usecase: "Ringkasan agregasi fleksibel satu klik.",
    hint1: "Gunakan `groupby('{{groupCol}}', dropna=False, as_index=False)`.",
    hint2: "Gunakan named aggregation untuk `total_omzet` dan `jumlah_tx`.",
    hint3: "Struktur: df.groupby('{{groupCol}}', ...).agg(total_omzet=('omzet','sum'), jumlah_tx=('id','count'))",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m33:${seed}`));
      const groupCol = ["kategori", "tanggal", "cabang_id"][Math.floor(rng() * 3)];
      return {
        params: { groupCol },
        datasetOverride: buildMutatedPandasDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
df_hasil = (
    df_penjualan_cabang.groupby(${JSON.stringify(groupCol)}, dropna=False, as_index=False)
    .agg(
        total_omzet=("omzet", "sum"),
        jumlah_tx=("id", "count"),
    )
    .sort_values(${JSON.stringify(groupCol)}, na_position="last")
    .reset_index(drop=True)
)`,
        logicDisplay: `groupby('${groupCol}')`,
      };
    },
  },
};
