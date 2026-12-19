import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t4m46Bundle: CompactMissionBundle = {
  def: {
    id: "t4-46-boss-etl-pos-multicabang",
    tier: 4,
    moduleCode: "4.6",
    isBoss: true,
    datasetId: "kafe-pos",
    title: "Boss 4: Pipeline ETL Ekspor POS Multi-Cabang",
    subtitle: "Rangkai fungsi pipeline pure Extract-Transform-Load yang siap dipakai ulang di Month-2 Refresh.",
    brief:
      "Bangun pipeline ETL modular untuk `pesanan_kafe` dan `cabang_kafe`: tulis fungsi `etl_pos(orders, branches)` yang (1) memfilter status `\"Lunas\"`, (2) menormalkan `kode_promo` (`None`/kosong → `\"NONE\"`, selain itu `.strip().upper()`), (3) menggabung `kota` cabang lewat hash lookup O(1), (4) mengagregasi total `netto` (`qty * (harga_satuan - diskon_unit)`) per `kota`, dan (5) mengembalikan list dict terurut `kota` naik `[{\"kota\": ..., \"total_netto\": ...}]`. Simpan hasil ke `hasil_etl`.",
    starterCode: `def etl_pos(orders, branches):\n    return []\nhasil_etl = etl_pos(pesanan_kafe, cabang_kafe)`,
    refCode: `def etl_pos(orders, branches):
    kota_map = {b["id"]: b["kota"].strip().title() for b in branches}
    agg = {}
    for o in orders:
        if str(o["status"]).strip().title() != "Lunas":
            continue
        _ = "NONE" if o["kode_promo"] is None or not str(o["kode_promo"]).strip() else str(o["kode_promo"]).strip().upper()
        kota = kota_map[o["cabang_id"]]
        netto = o["qty"] * (o["harga_satuan"] - o["diskon_unit"])
        agg[kota] = agg.get(kota, 0) + netto
    return [{"kota": k, "total_netto": agg[k]} for k in sorted(agg.keys())]

hasil_etl = etl_pos(pesanan_kafe, cabang_kafe)`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "hasil_etl" },
      expectedOrderMatters: true,
      mustPreserveInputs: true,
      requiredConstructs: ["hasFunctionDef", "call:get", "call:strip", "call:sorted"],
      forbiddenConstructs: ["hasEqNone", "hasBareExcept"],
      hiddenSeeds: ["dirty_text", "shuffle_order"],
      targetAttempts: 4,
    },
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status", "kode_promo"],
    logicDisplay: "Extract(orders, branches) → Transform(clean, join, agg) → Load(sorted list)",
    construct: "Boss Tier 4 reusable ETL function",
    hint1: "Bungkus seluruh transformasi dalam fungsi murni `etl_pos(orders, branches)` agar bisa dijalankan ulang untuk data Bulan-2.",
    hint2: "Normalisasi `status`, `kota`, dan `kode_promo`, pakai `dict.get()` untuk agregasi, lalu urutkan `kota` naik.",
    hint3: "Struktur: kota_map = {...}; for o in orders: ❬filter Lunas & agg netto❭; return [{'kota': k, 'total_netto': agg[k]} for k in sorted(agg)]",
    pitfall: "Jangan memutasi list `orders` atau `branches` di dalam fungsi ETL.",
    usecase: "Pipeline ETL harian POS yang otomatis terpakai ulang setiap bulan baru datang.",
    deepEquation: "ETL(data_bulan_N) → bersih, teragregasi, terurut, idempoten",
    deepConcept: "Boss Tier 4 menuntut kode yang *reusable* dan *idempoten*: menjalankan `etl_pos()` pada data bulan baru tidak memerlukan satu baris pun perubahan kode.",
    deepBad: "Skrip prosedural sekali pakai dengan nama kota di-hardcode.",
    deepGood: "def etl_pos(orders, branches):  # pure, O(n), tahan data kotor & bulan baru",
    skillWeights: {
      corePython: 0.25,
      dataCleaning: 0.2,
      pandasAnalytics: 0.1,
      architecturePerformance: 0.15,
      speedShortcuts: 0.0,
      automationEtl: 0.3,
    },
    conceptKeys: ["py.boss_t4", "py.etl_pipeline", "py.idempotent_transform"],
    estimatedMinutes: 14,
    tags: ["Boss", "Tier 4", "ETL"],
  },
  dasarNote: "Dasar: fungsi ETL modular POS lintas cabang yang siap Month-2 Refresh.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: ETL transaksi warung per metode bayar.",
      title: "Pipeline ETL Rekap Warung per Metode",
      subtitle: "Rancang fungsi ETL pure yang aman terhadap dirty_text dan extra_rows.",
      brief:
        "Tulis `etl_warung(tx, products)` yang menormalkan `metode_bayar` (`.strip().upper()`), mencari harga via hash lookup, lalu mengembalikan list terurut `[{\"metode\": ..., \"total\": ...}]`. Simpan ke `hasil_etl`.",
      datasetId: "warung-kas",
      starterCode: `def etl_warung(tx, products):\n    return []\nhasil_etl = etl_warung(transaksi_warung, produk_warung)`,
      refCode: `def etl_warung(tx, products):
    harga_map = {p["id"]: p["harga"] for p in products}
    agg = {}
    for t in tx:
        m = str(t["metode_bayar"]).strip().upper()
        val = t["qty"] * (harga_map[t["produk_id"]] - t["diskon_unit"])
        agg[m] = agg.get(m, 0) + val
    return [{"metode": k, "total": agg[k]} for k in sorted(agg.keys())]

hasil_etl = etl_warung(transaksi_warung, produk_warung)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_etl" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["hasFunctionDef", "call:get", "call:strip", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "transaksi_warung",
      targetColumns: ["produk_id", "qty", "diskon_unit", "metode_bayar"],
      logicDisplay: "etl_warung(tx, products) → sorted [{metode, total}]",
      construct: "pure ETL function",
      hint1: "Buat `harga_map` di dalam fungsi `etl_warung`.",
      hint2: "Normalisasi `metode_bayar` dengan `.strip().upper()` dan urutkan kunci hasil.",
      hint3: "Struktur: agg[m] = agg.get(m, 0) + val; return [{'metode': k, 'total': agg[k]} for k in sorted(agg)]",
      pitfall: "Mengakses variabel global `produk_warung` di dalam fungsi merusak reusability.",
      usecase: "Otomasi ETL kas harian dari banyak warung cabang.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: pipeline ETL Event JSON → agregasi channel.",
      title: "Pipeline ETL Log JSON Checkout",
      subtitle: "Transformasi payload bersarang ke ringkasan total per channel.",
      brief:
        "Tulis `etl_events(events)` yang menyaring `event_name == \"checkout\"`, menormalkan `payload.channel` (`.strip().lower()`), dan mengembalikan list terurut `[{\"channel\": ..., \"total\": ...}]`. Simpan ke `hasil_etl`.",
      datasetId: "json-events",
      starterCode: `def etl_events(events):\n    return []\nhasil_etl = etl_events(event_aplikasi)`,
      refCode: `def etl_events(events):
    agg = {}
    for ev in events:
        if str(ev["event_name"]).strip().lower() != "checkout":
            continue
        p = ev["payload"]
        ch = str(p.get("channel", "unknown")).strip().lower()
        agg[ch] = agg.get(ch, 0) + p.get("total", 0)
    return [{"channel": k, "total": agg[k]} for k in sorted(agg.keys())]

hasil_etl = etl_events(event_aplikasi)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_etl" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["hasFunctionDef", "call:get", "call:strip", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "dirty_text", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["event_name", "payload"],
      logicDisplay: "filter checkout → normalize channel → agg total",
      construct: "JSON ETL function",
      hint1: "Normalisasi `event_name` dan `channel` memakai `.strip().lower()`.",
      hint2: "Gunakan `.get('total', 0)` dan urutkan `channel` naik.",
      hint3: "Struktur: agg[ch] = agg.get(ch, 0) + p.get('total', 0)",
      pitfall: "Event `signup` tidak boleh ikut terhitung.",
      usecase: "Job ETL streaming log klik dan checkout aplikasi mobile/web.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: pipeline ETL DataFrame yang mengembalikan DataFrame terurut.",
      title: "Pipeline ETL DataFrame Multi-Cabang",
      subtitle: "Rancang fungsi ETL berbasis pandas untuk mengekspor ringkasan per kategori.",
      brief:
        "Tulis fungsi `etl_branch(df_sales)` yang membuat salinan `.copy()`, menormalkan `kategori` (`.str.strip().str.title()`), mengelompokkan `total_omzet` dan `total_margin` per `kategori`, lalu mengembalikan DataFrame terurut `kategori` naik. Simpan ke `df_hasil`.",
      datasetId: "branch-sales",
      starterCode: `import pandas as pd\ndef etl_branch(df_sales):\n    return None\ndf_hasil = etl_branch(df_penjualan_cabang)`,
      refCode: `import pandas as pd

def etl_branch(df_sales):
    df = df_sales.copy()
    df["kategori"] = df["kategori"].astype(str).str.strip().str.title()
    return (
        df.groupby("kategori", as_index=False)
        .agg(
            total_omzet=("omzet", "sum"),
            total_margin=("margin", "sum"),
        )
        .sort_values("kategori")
        .reset_index(drop=True)
    )

df_hasil = etl_branch(df_penjualan_cabang)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["import:pandas", "hasFunctionDef", "call:groupby"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["extra_rows", "dirty_text", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["kategori", "omzet", "margin"],
      logicDisplay: "df.copy() → str.strip().title() → groupby.agg → sort_values",
      construct: "reusable pandas ETL function",
      hint1: "Panggil `df_sales.copy()` di dalam fungsi agar DataFrame input tidak termutasi.",
      hint2: "Normalisasi `kategori` dengan `.astype(str).str.strip().str.title()` sebelum `.groupby()`.",
      hint3: "Struktur: df = df_sales.copy(); df['kategori'] = ...; return df.groupby('kategori', as_index=False).agg(...)",
      pitfall: "Tanpa `.copy()`, modifikasi kolom `kategori` merusak DataFrame pemanggil (D3).",
      usecase: "Modul ETL bulanan siap dijadwalkan di Airflow atau cron job.",
    },
  ],
  dynamic: {
    note: "Skenario Boss 4 dinamis ({{seedTag}}) dengan minimal qty {{minQty}}.",
    title: "ETL POS Filter qty >= {{minQty}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset kafe diacak ({{seedTag}}). Jalankan `etl_pos` hanya untuk pesanan `Lunas` dengan `qty >= {{minQty}}`. Simpan ke `hasil_etl`.",
    construct: "Boss Tier 4 ETL function",
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status"],
    pitfall: "Saring `o['qty'] >= {{minQty}}` di dalam `etl_pos`.",
    usecase: "Pipeline ETL dinamis berdasarkan ambang ukuran order.",
    hint1: "Tambahkan syarat `o['qty'] < {{minQty}}` untuk melewati order kecil.",
    hint2: "Agregasi `netto` per `kota` yang dinormalisasi lalu urutkan.",
    hint3: "Struktur: if status != 'Lunas' or o['qty'] < {{minQty}}: continue",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m46:${seed}`));
      const minQty = [1, 2, 3][Math.floor(rng() * 3)];
      return {
        params: { minQty },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def etl_pos(orders, branches):\n    return []\nhasil_etl = etl_pos(pesanan_kafe, cabang_kafe)`,
        refCode: `def etl_pos(orders, branches):
    kota_map = {b["id"]: b["kota"].strip().title() for b in branches}
    agg = {}
    for o in orders:
        if str(o["status"]).strip().title() != "Lunas" or o["qty"] < ${minQty}:
            continue
        kota = kota_map[o["cabang_id"]]
        netto = o["qty"] * (o["harga_satuan"] - o["diskon_unit"])
        agg[kota] = agg.get(kota, 0) + netto
    return [{"kota": k, "total_netto": agg[k]} for k in sorted(agg.keys())]

hasil_etl = etl_pos(pesanan_kafe, cabang_kafe)`,
        logicDisplay: `qty >= ${minQty}`,
      };
    },
  },
};
