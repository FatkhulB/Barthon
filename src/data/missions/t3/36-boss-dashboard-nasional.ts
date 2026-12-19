import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedPandasDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t3m36Bundle: CompactMissionBundle = {
  def: {
    id: "t3-36-boss-dashboard-nasional",
    tier: 3,
    moduleCode: "3.6",
    isBoss: true,
    datasetId: "branch-sales",
    title: "Boss 3: Dashboard Performa Penjualan Nasional",
    subtitle: "Integrasikan groupby anti fan-out, merge bervalidasi, target vs actual, dan ranking.",
    brief:
      "Bangun tabel ringkasan eksekutif `df_hasil`: pre-agregasi `df_penjualan_cabang` per `cabang_id` (`total_omzet`, `total_margin`, `jumlah_tx`). Gabungkan ke `df_cabang` (`how='left'`, `validate='one_to_one'`) lalu ke `df_wilayah` (`validate='many_to_one'`). Isi nilai kosong dengan `0`, hitung `margin_pct = (total_margin / total_omzet * 100).round(2)` (fillna 0), `capai_pct = (total_omzet / target_bulanan * 100).round(2)`, dan `peringkat = rank(method='dense', ascending=False).astype(int)` berdasarkan `total_omzet`. Pilih `[\"kode_cabang\", \"nama_wilayah\", \"total_omzet\", \"margin_pct\", \"capai_pct\", \"peringkat\"]`, urutkan `peringkat` naik lalu `kode_cabang` naik.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
agg = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(
    total_omzet=("omzet", "sum"),
    total_margin=("margin", "sum"),
    jumlah_tx=("id", "count"),
)
c = df_cabang.merge(agg, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")
c = c.merge(df_wilayah, left_on="wilayah_id", right_on="id", suffixes=("", "_wil"), validate="many_to_one")
for col in ["total_omzet", "total_margin", "jumlah_tx"]:
    c[col] = c[col].fillna(0)
c["margin_pct"] = (c["total_margin"] / c["total_omzet"] * 100).fillna(0).round(2)
c["capai_pct"] = (c["total_omzet"] / c["target_bulanan"] * 100).round(2)
c["peringkat"] = c["total_omzet"].rank(method="dense", ascending=False).astype(int)
df_hasil = (
    c[["kode_cabang", "nama_wilayah", "total_omzet", "margin_pct", "capai_pct", "peringkat"]]
    .sort_values(["peringkat", "kode_cabang"])
    .reset_index(drop=True)
)`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas", "call:groupby", "call:merge", "call:rank"],
      forbiddenConstructs: ["usesIterrows"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 5,
    },
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["cabang_id", "omzet", "margin", "id"],
    logicDisplay: "agg(cabang) ⋈ df_cabang ⋈ df_wilayah → KPI margin/capai/rank",
    construct: "Boss Tier 3 dashboard vektor",
    hint1: "Pre-agregasi fakta penjualan dulu sebelum digabung dengan dimensi cabang dan wilayah.",
    hint2: "Gunakan `validate='one_to_one'` dan `validate='many_to_one'`, lalu `.fillna(0)` sebelum menghitung rasio.",
    hint3: "Struktur: agg = ...; c = df_cabang.merge(agg, ...).merge(df_wilayah, ...); hitung margin_pct, capai_pct, peringkat",
    pitfall: "Jangan lupa `.fillna(0)` pada `margin_pct` untuk berjaga-jaga terhadap cabang beromzet 0.",
    usecase: "Laporan performa jaringan retail nasional bulanan untuk direksi.",
    deepEquation: "Dashboard = PreAgg(Fakta) ⋈ Dimensi(Cabang) ⋈ Dimensi(Wilayah) + KPI + Rank",
    deepConcept: "Boss Tier 3 memadukan seluruh kekuatan `pandas`: seleksi vektor, penanganan null, named aggregation, star-schema merge bervalidasi, dan window ranking.",
    deepBad: "Merge mentah semua tabel + iterrows() untuk menghitung margin dan ranking.",
    deepGood: "Pre-agregasi → validate merge → vektorisasi KPI → rank(method='dense').",
    skillWeights: {
      corePython: 0.1,
      dataCleaning: 0.1,
      pandasAnalytics: 0.55,
      architecturePerformance: 0.1,
      speedShortcuts: 0.05,
      automationEtl: 0.1,
    },
    conceptKeys: ["pd.boss_t3", "pd.merge_validate", "pd.rank_dense"],
    estimatedMinutes: 14,
    tags: ["Boss", "Tier 3", "pandas"],
  },
  dasarNote: "Dasar: integrasi penuh star-schema `pandas` untuk dashboard cabang nasional.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: KPI agregat tingkat wilayah nasional.",
      title: "Dashboard Ringkas Tingkat Wilayah",
      subtitle: "Hitung total omzet, total target, dan pencapaian per wilayah.",
      brief:
        "Pre-agregasi `omzet` per `cabang_id`, merge ke `df_cabang` dan `df_wilayah`, lalu kelompokkan per `nama_wilayah` untuk mendapatkan `total_omzet` dan `total_target` (`target_bulanan`). Tambahkan `capai_pct = (total_omzet / total_target * 100).round(2)`, urutkan `nama_wilayah` naik ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
agg = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(omzet=("omzet", "sum"))
c = df_cabang.merge(agg, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")
c = c.merge(df_wilayah, left_on="wilayah_id", right_on="id", suffixes=("", "_wil"), validate="many_to_one")
c["omzet"] = c["omzet"].fillna(0)
w = c.groupby("nama_wilayah", as_index=False).agg(
    total_omzet=("omzet", "sum"),
    total_target=("target_bulanan", "sum"),
)
w["capai_pct"] = (w["total_omzet"] / w["total_target"] * 100).round(2)
df_hasil = w.sort_values("nama_wilayah").reset_index(drop=True)`,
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
      logicDisplay: "groupby(wilayah) setelah pre-agg cabang",
      construct: "2-stage groupby + merge",
      hint1: "Jangan menjumlahkan `target_bulanan` sebelum pre-agregasi `df_penjualan_cabang`.",
      hint2: "Merge ke cabang lalu ke wilayah, baru `groupby('nama_wilayah')`.",
      hint3: "Struktur: w = c.groupby('nama_wilayah', as_index=False).agg(total_omzet=..., total_target=...)",
      pitfall: "Menjumlahkan `target_bulanan` di level baris transaksi akan melipatgandakan target.",
      usecase: "Evaluasi kuota penjualan regional per kepala wilayah.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: kontribusi kategori per wilayah dengan pivot_table.",
      title: "Matriks Kontribusi Wilayah × Kategori",
      subtitle: "Gabungkan fakta dengan wilayah lalu bentuk pivot_table.",
      brief:
        "Join `df_penjualan_cabang` → `df_cabang` (`many_to_one`) → `df_wilayah` (`many_to_one`). Bentuk `pd.pivot_table` (`index='nama_wilayah'`, `columns='kategori'`, `values='omzet'`, `aggfunc='sum'`, `fill_value=0`). Bersihkan `columns.name = None`, urutkan indeks naik, reset indeks ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
cw = df_cabang.merge(df_wilayah, left_on="wilayah_id", right_on="id", suffixes=("", "_wil"), validate="many_to_one")
full = df_penjualan_cabang.merge(cw[["id", "nama_wilayah"]], left_on="cabang_id", right_on="id", suffixes=("", "_c"), validate="many_to_one")
pt = pd.pivot_table(
    full,
    index="nama_wilayah",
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
        requiredConstructs: ["import:pandas", "call:merge", "call:pivot_table"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "kategori", "omzet"],
      logicDisplay: "join wilayah → pivot_table(wilayah × kategori)",
      construct: "merge(many_to_one) + pivot_table",
      hint1: "Pastikan `validate='many_to_one'` di kedua langkah merge.",
      hint2: "Bersihkan `pt.columns.name = None` sebelum `.reset_index()`.",
      hint3: "Struktur: pt = pd.pivot_table(full, index='nama_wilayah', columns='kategori', values='omzet', ...)",
      pitfall: "Lupa `fill_value=0` meninggalkan `NaN` di kombinasi wilayah-kategori kosong.",
      usecase: "Membandingkan selera kategori produk antar pulau/wilayah.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: porsi omzet tiap cabang terhadap total nasional.",
      title: "Porsi Kontribusi Nasional (%) & Pareto Cabang",
      subtitle: "Hitung kontribusi dan kumulatif omzet setiap cabang terhadap total nasional.",
      brief:
        "Pre-agregasi `omzet` per `cabang_id`, merge left `one_to_one` ke `df_cabang`. Urutkan `total_omzet` menurun (tie-break `kode_cabang` naik). Hitung `share_pct = (total_omzet / sum * 100).round(2)` dan `kumulatif_pct = share_pct.cumsum().round(2)`. Pilih `[\"kode_cabang\", \"total_omzet\", \"share_pct\", \"kumulatif_pct\"]` ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
agg = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_omzet=("omzet", "sum"))
m = df_cabang.merge(agg, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")
m["total_omzet"] = m["total_omzet"].fillna(0)
m = m.sort_values(["total_omzet", "kode_cabang"], ascending=[False, True]).reset_index(drop=True)
m["share_pct"] = (m["total_omzet"] / m["total_omzet"].sum() * 100).round(2)
m["kumulatif_pct"] = m["share_pct"].cumsum().round(2)
df_hasil = m[["kode_cabang", "total_omzet", "share_pct", "kumulatif_pct"]]`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:groupby", "call:merge", "call:cumsum"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["cabang_id", "omzet"],
      logicDisplay: "share_pct = omzet / sum * 100  |  kumulatif_pct = cumsum()",
      construct: "merge + share + cumsum",
      hint1: "Urutkan `total_omzet` menurun sebelum menghitung `kumulatif_pct`.",
      hint2: "Gunakan `.fillna(0)` pada `total_omzet`.",
      hint3: "Struktur: m['share_pct'] = ...; m['kumulatif_pct'] = m['share_pct'].cumsum().round(2)",
      pitfall: "Tanpa tie-break `kode_cabang`, urutan dua cabang sama besar bisa tidak stabil.",
      usecase: "Identifikasi cabang penyumbang 80% pendapatan nasional.",
    },
  ],
  dynamic: {
    note: "Skenario Boss 3 dinamis ({{seedTag}}) dengan bonus target {{bonusPct}}%.",
    title: "Dashboard Nasional — Target +{{bonusPct}}% (Dinamis #{{seedTag}})",
    brief:
      "Dataset cabang diacak ({{seedTag}}). Bangun `df_hasil` Boss 3 namun hitung `capai_pct` terhadap `target_bulanan * {{mult}}`.",
    construct: "Boss Tier 3 dashboard",
    targetDatasetVar: "df_penjualan_cabang",
    targetColumns: ["cabang_id", "omzet", "margin"],
    pitfall: "Gunakan faktor target `{{mult}}` sesuai instruksi.",
    usecase: "Simulasi pencapaian target nasional saat kuota naik.",
    hint1: "Ikuti struktur pre-agregasi dan merge bervalidasi Boss 3.",
    hint2: "Kalikan `target_bulanan` dengan `{{mult}}` saat menghitung `capai_pct`.",
    hint3: "Struktur: c['capai_pct'] = (c['total_omzet'] / (c['target_bulanan'] * {{mult}}) * 100).round(2)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m36:${seed}`));
      const bonusPct = [0, 5, 10][Math.floor(rng() * 3)];
      const mult = (1 + bonusPct / 100).toFixed(2);
      return {
        params: { bonusPct, mult },
        datasetOverride: buildMutatedPandasDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
agg = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(
    total_omzet=("omzet", "sum"),
    total_margin=("margin", "sum"),
    jumlah_tx=("id", "count"),
)
c = df_cabang.merge(agg, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")
c = c.merge(df_wilayah, left_on="wilayah_id", right_on="id", suffixes=("", "_wil"), validate="many_to_one")
for col in ["total_omzet", "total_margin", "jumlah_tx"]:
    c[col] = c[col].fillna(0)
c["margin_pct"] = (c["total_margin"] / c["total_omzet"] * 100).fillna(0).round(2)
c["capai_pct"] = (c["total_omzet"] / (c["target_bulanan"] * ${mult}) * 100).round(2)
c["peringkat"] = c["total_omzet"].rank(method="dense", ascending=False).astype(int)
df_hasil = (
    c[["kode_cabang", "nama_wilayah", "total_omzet", "margin_pct", "capai_pct", "peringkat"]]
    .sort_values(["peringkat", "kode_cabang"])
    .reset_index(drop=True)
)`,
        logicDisplay: `target * ${mult}`,
      };
    },
  },
};
