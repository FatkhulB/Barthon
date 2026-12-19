import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t2m26Bundle: CompactMissionBundle = {
  def: {
    id: "t2-26-csv-json-hash-join",
    tier: 2,
    moduleCode: "2.6",
    datasetId: "json-events",
    title: "Parsing csv / json & Hash Join O(1)",
    subtitle: "Gunakan json.dumps/loads dan io.StringIO/csv.DictReader serta indeks dict O(1).",
    brief:
      "Gunakan `csv.DictReader` bersama `io.StringIO` untuk membaca string CSV `raw_csv = \"sku,harga\\nWRG-01,8000\\nWRG-04,16000\\nWRG-05,24000\\nWRG-08,74000\"` menjadi dict lookup `harga_csv` (`sku -> int(harga)`). Lalu serialisasi `harga_csv` dengan `json.dumps(..., sort_keys=True)` ke `harga_json`.",
    starterCode: `import csv\nimport io\nimport json\nraw_csv = "sku,harga\\nWRG-01,8000\\nWRG-04,16000\\nWRG-05,24000\\nWRG-08,74000"\nharga_json = ""`,
    refCode: `import csv
import io
import json
raw_csv = "sku,harga\\nWRG-01,8000\\nWRG-04,16000\\nWRG-05,24000\\nWRG-08,74000"
reader = csv.DictReader(io.StringIO(raw_csv))
harga_csv = {row["sku"]: int(row["harga"]) for row in reader}
harga_json = json.dumps(harga_csv, sort_keys=True)`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "harga_json" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:csv", "import:io", "import:json", "call:DictReader", "call:dumps"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "event_aplikasi",
    targetColumns: ["event_name", "payload"],
    logicDisplay: "csv.DictReader(io.StringIO(raw)) → {sku: int(harga)} → json.dumps(..., sort_keys=True)",
    construct: "csv.DictReader + io.StringIO + json.dumps",
    hint1: "Bungkus string CSV memakai `io.StringIO(raw_csv)` agar bisa dibaca oleh `csv.DictReader`.",
    hint2: "Konversi `row['harga']` ke `int`, lalu serialisasi dengan `json.dumps(..., sort_keys=True)`.",
    hint3: "Struktur: reader = csv.DictReader(io.StringIO(raw_csv)); m = {r['sku']: int(r['harga']) for r in reader}; json.dumps(m, sort_keys=True)",
    pitfall: "Tanpa `sort_keys=True`, urutan kunci JSON bisa berubah antar eksekusi.",
    usecase: "Parsing CSV ekspor dari sistem eksternal dan meneruskannya sebagai payload JSON bersih.",
    deepEquation: "CSV text → io.StringIO → DictReader → Hash Map O(1) → JSON",
    deepConcept: "Modul standar `csv` menangani tanda kutip dan koma di dalam kolom jauh lebih aman dibanding `.split(',')`. `io.StringIO` membuat string di memori berperilaku seperti file tanpa menyentuh disk.",
    deepBad: "line.split(',')  # langsung rusak bila ada koma di dalam nama produk!",
    deepGood: "csv.DictReader(io.StringIO(raw_csv))",
    skillWeights: {
      corePython: 0.35,
      dataCleaning: 0.2,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.15,
      speedShortcuts: 0.05,
      automationEtl: 0.2,
    },
    conceptKeys: ["py.csv_dictreader", "py.json_serde", "py.hash_join_o1"],
    estimatedMinutes: 7,
    tags: ["Tier 2", "CSV", "JSON"],
  },
  dasarNote: "Dasar: membaca CSV dari memori via `io.StringIO` dan ekspor JSON terurut.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: parsing JSON string lalu agregasi event checkout.",
      title: "JSON Round-Trip & Agregasi Total Checkout",
      subtitle: "Serialisasi event_aplikasi ke JSON lalu baca ulang dan jumlahkan nominal checkout.",
      brief:
        "Ubah `event_aplikasi` menjadi JSON dengan `json.dumps`, lalu parse ulang dengan `json.loads`. Hitung total `payload[\"total\"]` untuk event bernama `\"checkout\"` ke dalam `total_checkout`.",
      starterCode: `import json\ntotal_checkout = 0`,
      refCode: `import json
raw_json = json.dumps(event_aplikasi)
parsed = json.loads(raw_json)
total_checkout = sum(
    ev["payload"].get("total", 0)
    for ev in parsed
    if ev["event_name"] == "checkout"
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "total_checkout" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:json", "call:dumps", "call:loads"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["event_name", "payload"],
      logicDisplay: "json.loads(json.dumps(events)) → sum(total for checkout)",
      construct: "json.dumps() + json.loads()",
      hint1: "Pastikan memakai `json.dumps` lalu `json.loads`.",
      hint2: "Gunakan `.get('total', 0)` pada `payload` untuk berjaga-jaga.",
      hint3: "Struktur: parsed = json.loads(json.dumps(event_aplikasi)); sum(ev['payload'].get('total', 0) ...)",
      pitfall: "Mengakses `ev['payload']['total']` tanpa filter `event_name == 'checkout'` akan error di event `signup`.",
      usecase: "Deserialisasi antrean event JSON dari message broker.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: hash join O(1) antara pesanan kafe dan menu kafe.",
      title: "Hash Join O(1) Pesanan Kafe ↔ HPP Menu",
      subtitle: "Hitung total laba kotor kafe menggunakan indeks dict menu_id tanpa nested loop.",
      brief:
        "Buat indeks dict `hpp_by_id` dari `menu_kafe` (`id -> hpp`). Iterasi `pesanan_kafe` berstatus `\"Lunas\"` dan akumulasikan laba kotor `qty * (harga_satuan - diskon_unit - hpp)` ke `laba_kotor_kafe`.",
      datasetId: "kafe-pos",
      starterCode: `laba_kotor_kafe = 0`,
      refCode: `hpp_by_id = {m["id"]: m["hpp"] for m in menu_kafe}
laba_kotor_kafe = sum(
    o["qty"] * (o["harga_satuan"] - o["diskon_unit"] - hpp_by_id[o["menu_id"]])
    for o in pesanan_kafe
    if o["status"] == "Lunas"
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "laba_kotor_kafe" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasComprehension"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["menu_id", "qty", "harga_satuan", "diskon_unit", "status"],
      logicDisplay: "hpp_map = {m['id']: m['hpp']}  |  sum(qty * (harga - diskon - hpp))",
      construct: "dict hash join O(1)",
      hint1: "Bangun `hpp_by_id` sekali saja sebelum iterasi pesanan.",
      hint2: "Saring status `\"Lunas\"` lalu kurangi `hpp_by_id[o['menu_id']]`.",
      hint3: "Struktur: hpp_map = {...}; sum(o['qty'] * (o['harga_satuan'] - o['diskon_unit'] - hpp_map[o['menu_id']]) ...)",
      pitfall: "Join memakai nested loop menyebabkan performa O(n×m) saat transaksi ribuan.",
      usecase: "Perhitungan HPP dan margin riil lintas tabel transaksi dan master menu.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: mencegah duplikasi fan-out saat menggabungkan order & retur.",
      title: "Hash Join Anti Fan-Out: Faktur & Total Retur",
      subtitle: "Pre-agregasi retur per faktur_id sebelum join ke faktur_retail.",
      brief:
        "Untuk mencegah fan-out, bangun terlebih dahulu `retur_by_faktur` (`faktur_id -> sum(qty_retur)`). Gabungkan ke `faktur_retail` (urut `no_faktur`) untuk menyusun `rekap_netto_qty` berisi `{no_faktur, qty_netto: qty - total_retur}`.",
      datasetId: "toko-retail",
      starterCode: `rekap_netto_qty = []`,
      refCode: `retur_by_faktur = {}
for r in retur_retail:
    fid = r["faktur_id"]
    retur_by_faktur[fid] = retur_by_faktur.get(fid, 0) + r["qty_retur"]
rekap_netto_qty = [
    {
        "no_faktur": f["no_faktur"],
        "qty_netto": f["qty"] - retur_by_faktur.get(f["id"], 0),
    }
    for f in sorted(faktur_retail, key=lambda x: x["no_faktur"])
]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "rekap_netto_qty" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:get", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["fanout", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["id", "no_faktur", "qty"],
      logicDisplay: "pre-agg retur[faktur_id] → join 1:1 ke faktur",
      construct: "pre-aggregated hash join",
      hint1: "Jangan menggabungkan baris mentah `retur_retail` langsung ke `faktur_retail`.",
      hint2: "Jumlahkan dulu `qty_retur` per `faktur_id` menggunakan `.get()` agar kebal seed `fanout`.",
      hint3: "Struktur: retur_map[fid] = retur_map.get(fid, 0) + r['qty_retur']; qty - retur_map.get(f['id'], 0)",
      pitfall: "Join 1-ke-banyak tanpa pre-agregasi menggandakan `qty` faktur saat ada retur duplikat.",
      usecase: "Laporan penjualan bersih anti double-counting saat ada banyak retur per nota.",
    },
  ],
  dynamic: {
    note: "Skenario CSV→JSON dinamis ({{seedTag}}) dengan bonus harga {{bonus}}.",
    title: "CSV → JSON + Markup Rp {{bonus}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset event diacak ({{seedTag}}). Parse CSV `raw_csv` memakai `csv.DictReader(io.StringIO(...))`, tambahkan `{{bonus}}` ke setiap harga, lalu serialisasi dengan `json.dumps(..., sort_keys=True)` ke `harga_json`.",
    construct: "csv.DictReader + json.dumps",
    targetDatasetVar: "event_aplikasi",
    targetColumns: ["event_name"],
    pitfall: "Tambahkan markup `{{bonus}}` dan gunakan `sort_keys=True`.",
    usecase: "Transformasi harga katalog CSV menjadi feed API JSON.",
    hint1: "Gunakan `io.StringIO(raw_csv)` bersama `csv.DictReader`.",
    hint2: "Tambahkan `{{bonus}}` ke `int(row['harga'])`.",
    hint3: "Struktur: m = {r['sku']: int(r['harga']) + {{bonus}} for r in reader}; json.dumps(m, sort_keys=True)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m26:${seed}`));
      const bonus = [0, 500, 1000][Math.floor(rng() * 3)];
      return {
        params: { bonus },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `import csv\nimport io\nimport json\nraw_csv = "sku,harga\\nWRG-01,8000\\nWRG-04,16000\\nWRG-05,24000\\nWRG-08,74000"\nharga_json = ""`,
        refCode: `import csv
import io
import json
raw_csv = "sku,harga\\nWRG-01,8000\\nWRG-04,16000\\nWRG-05,24000\\nWRG-08,74000"
reader = csv.DictReader(io.StringIO(raw_csv))
harga_csv = {row["sku"]: int(row["harga"]) + ${bonus} for row in reader}
harga_json = json.dumps(harga_csv, sort_keys=True)`,
        logicDisplay: `int(row['harga']) + ${bonus}`,
      };
    },
  },
};
