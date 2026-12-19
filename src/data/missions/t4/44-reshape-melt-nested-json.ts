import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t4m44Bundle: CompactMissionBundle = {
  def: {
    id: "t4-44-reshape-melt-nested-json",
    tier: 4,
    moduleCode: "4.4",
    datasetId: "json-events",
    title: "Reshaping (melt, explode) & Nested JSON",
    subtitle: "Ratakan payload JSON bersarang memakai pd.json_normalize dan ubah tabel lebar jadi tidy data.",
    brief:
      "Gunakan `pd.json_normalize(event_aplikasi)` untuk meratakan `event_aplikasi`. Ambil kolom `[\"id\", \"event_name\", \"payload.channel\", \"payload.total\"]`, isi nilai kosong `payload.total` dengan `0`, urutkan `id` naik, dan simpan ke `df_hasil`.",
    starterCode: `import pandas as pd\ndf_hasil = None`,
    refCode: `import pandas as pd
norm = pd.json_normalize(event_aplikasi)
norm["payload.total"] = norm["payload.total"].fillna(0)
df_hasil = (
    norm[["id", "event_name", "payload.channel", "payload.total"]]
    .sort_values("id")
    .reset_index(drop=True)
)`,
    gradingSpec: {
      checkTarget: { kind: "dataframe", name: "df_hasil" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:pandas", "call:json_normalize"],
      forbiddenConstructs: ["usesIterrows"],
      complexityBudget: { forbidIterrows: true },
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "event_aplikasi",
    targetColumns: ["id", "event_name", "payload"],
    logicDisplay: 'pd.json_normalize(event_aplikasi)[["id","event_name","payload.channel","payload.total"]]',
    construct: "pd.json_normalize()",
    hint1: "Jangan menulis loop manual untuk membongkar dict `payload`.",
    hint2: "Gunakan `pd.json_normalize(event_aplikasi)` lalu `.fillna(0)` pada `payload.total`.",
    hint3: "Struktur: norm = pd.json_normalize(event_aplikasi); norm['payload.total'] = norm['payload.total'].fillna(0)",
    pitfall: "Event `signup` tidak memiliki `payload.total` sehingga menjadi `NaN` sebelum di-`fillna(0)`.",
    usecase: "Mengubah log webhook JSON bersarang dari API menjadi tabel analitik siap query.",
    deepEquation: "nested dict → pd.json_normalize → flat columns (payload.channel, payload.total)",
    deepConcept: "`pd.json_normalize` meratakan objek JSON bertingkat menjadi kolom bertitik (`a.b`), sedangkan `pd.melt` mengubah tabel melebar menjadi *tidy data* dan `.explode()` membongkar kolom bertipe list.",
    deepBad: "[ev['payload'].get('channel') for ev in event_aplikasi]  # manual per field",
    deepGood: "pd.json_normalize(event_aplikasi)",
    skillWeights: {
      corePython: 0.15,
      dataCleaning: 0.2,
      pandasAnalytics: 0.35,
      architecturePerformance: 0.05,
      speedShortcuts: 0.0,
      automationEtl: 0.25,
    },
    conceptKeys: ["pd.json_normalize", "pd.melt_tidy", "pd.explode"],
    estimatedMinutes: 6,
    tags: ["Tier 4", "JSON", "Reshape"],
  },
  dasarNote: "Dasar: meratakan JSON bersarang dengan `pd.json_normalize`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: .explode() untuk menghitung frekuensi tiap tag event.",
      title: "Hitung Frekuensi Tag dengan .explode()",
      subtitle: "Ubah kolom list tags menjadi satu baris per tag lalu agregasi.",
      brief:
        "Bentuk DataFrame dari `event_aplikasi`, panggil `.explode(\"tags\")`, bersihkan dengan `.str.strip().str.lower()`, lalu hitung frekuensi tiap tag menjadi `df_hasil` berkolom `[\"tag\", \"jumlah\"]` (urut `tag` naik).",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df = pd.DataFrame(event_aplikasi).explode("tags")
df["tag"] = df["tags"].astype(str).str.strip().str.lower()
df_hasil = (
    df.groupby("tag", as_index=False)
    .agg(jumlah=("id", "count"))
    .sort_values("tag")
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:explode", "call:groupby"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["id", "tags"],
      logicDisplay: 'df.explode("tags").groupby("tag").agg(jumlah=("id","count"))',
      construct: "DataFrame.explode() + groupby",
      hint1: "Panggil `.explode('tags')` agar tiap elemen list menjadi satu baris.",
      hint2: "Normalisasi `tag` dengan `.str.strip().str.lower()` sebelum `.groupby()`.",
      hint3: "Struktur: df = pd.DataFrame(event_aplikasi).explode('tags'); df.groupby('tag', as_index=False).agg(...)",
      pitfall: "Tanpa `.explode()`, nilai list tidak bisa di-groupby langsung (`TypeError: unhashable type: 'list'`).",
      usecase: "Analisis hashtag, label tiket support, dan multi-kategori produk.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: pd.melt() untuk mengubah tabel lebar ke format panjang (tidy).",
      title: "Unpivot Laporan Bulanan dengan pd.melt()",
      subtitle: "Ubah kolom omzet_tunai dan omzet_qris menjadi pasangan (metode, nominal).",
      brief:
        "Buat DataFrame `df_kas = pd.DataFrame(kas_harian)`. Gunakan `pd.melt` dengan `id_vars=[\"tanggal\"]`, `value_vars=[\"omzet_tunai\", \"omzet_qris\"]`, `var_name=\"metode\"`, dan `value_name=\"nominal\"`. Urutkan `[\"tanggal\", \"metode\"]` naik ke `df_hasil`.",
      datasetId: "warung-kas",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
df_kas = pd.DataFrame(kas_harian)
df_hasil = (
    pd.melt(
        df_kas,
        id_vars=["tanggal"],
        value_vars=["omzet_tunai", "omzet_qris"],
        var_name="metode",
        value_name="nominal",
    )
    .sort_values(["tanggal", "metode"])
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:melt"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "kas_harian",
      targetColumns: ["tanggal", "omzet_tunai", "omzet_qris"],
      logicDisplay: 'pd.melt(df, id_vars=["tanggal"], value_vars=[...])',
      construct: "pd.melt() unpivot",
      hint1: "Gunakan `id_vars=['tanggal']` dan `value_vars=['omzet_tunai', 'omzet_qris']`.",
      hint2: "Atur `var_name='metode'` dan `value_name='nominal'`, lalu urutkan `['tanggal', 'metode']`.",
      hint3: "Struktur: pd.melt(df_kas, id_vars=['tanggal'], value_vars=..., var_name='metode', value_name='nominal')",
      pitfall: "Tanpa `.sort_values(['tanggal', 'metode'])`, hasil gagal pada seed `shuffle_order`.",
      usecase: "Mengubah laporan Excel melebar (Jan/Feb/Mar) menjadi tidy data untuk visualisasi BI.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: json_normalize dengan record_path untuk array items bersarang.",
      title: "Ratakan Item Checkout (record_path)",
      subtitle: "Gunakan pd.json_normalize dengan record_path pada item pesanan bersarang.",
      brief:
        "Saring event `\"checkout\"` dari `event_aplikasi`. Gunakan `pd.json_normalize(checkouts, record_path=[\"payload\", \"items\"], meta=[\"id\", \"user_id\"])`. Agregasikan total `qty` per `sku`, urutkan `sku` naik ke `df_hasil`.",
      starterCode: `import pandas as pd\ndf_hasil = None`,
      refCode: `import pandas as pd
checkouts = [ev for ev in event_aplikasi if ev["event_name"] == "checkout"]
items_df = pd.json_normalize(
    checkouts,
    record_path=["payload", "items"],
    meta=["id", "user_id"],
)
df_hasil = (
    items_df.groupby("sku", as_index=False)
    .agg(total_qty=("qty", "sum"))
    .sort_values("sku")
    .reset_index(drop=True)
)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:pandas", "call:json_normalize", "call:groupby"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["event_name", "payload"],
      logicDisplay: 'pd.json_normalize(checkouts, record_path=["payload","items"], meta=["id","user_id"])',
      construct: "json_normalize(record_path=...)",
      hint1: "Saring hanya event `'checkout'` terlebih dahulu karena event `'signup'` tidak punya `payload.items`.",
      hint2: "Kirim `record_path=['payload', 'items']` ke `pd.json_normalize()` lalu `groupby('sku')`.",
      hint3: "Struktur: items_df = pd.json_normalize(checkouts, record_path=['payload', 'items'], meta=['id', 'user_id'])",
      pitfall: "Menjalankan `record_path` pada event yang tidak memiliki array `items` memicu `KeyError`.",
      usecase: "Membongkar payload order JSON e-commerce menjadi tabel fakta item SKU.",
    },
  ],
  dynamic: {
    note: "Skenario JSON normalize dinamis ({{seedTag}}) dengan nilai pengisi null {{fillVal}}.",
    title: "json_normalize fillna={{fillVal}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset event diacak ({{seedTag}}). Ratakan `event_aplikasi` dengan `pd.json_normalize`, isi `payload.total` kosong dengan `{{fillVal}}`, urutkan `id` naik ke `df_hasil`.",
    construct: "pd.json_normalize()",
    targetDatasetVar: "event_aplikasi",
    targetColumns: ["id", "event_name", "payload"],
    pitfall: "Gunakan nilai pengisi `{{fillVal}}`.",
    usecase: "Flatten payload JSON dengan nilai default dinamis.",
    hint1: "Panggil `pd.json_normalize(event_aplikasi)`.",
    hint2: "Panggil `.fillna({{fillVal}})` pada kolom `payload.total`.",
    hint3: "Struktur: norm['payload.total'] = norm['payload.total'].fillna({{fillVal}})",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m44:${seed}`));
      const fillVal = [0, -1][Math.floor(rng() * 2)];
      return {
        params: { fillVal },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `import pandas as pd\ndf_hasil = None`,
        refCode: `import pandas as pd
norm = pd.json_normalize(event_aplikasi)
norm["payload.total"] = norm["payload.total"].fillna(${fillVal})
df_hasil = (
    norm[["id", "event_name", "payload.total"]]
    .sort_values("id")
    .reset_index(drop=True)
)`,
        logicDisplay: `fillna(${fillVal})`,
      };
    },
  },
};
