import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t2m21Bundle: CompactMissionBundle = {
  def: {
    id: "t2-21-comprehension-enumerate-zip",
    tier: 2,
    moduleCode: "2.1",
    datasetId: "warung-kas",
    title: "Comprehension, enumerate & zip",
    subtitle: "Tulis list/dict comprehension bersih bersama enumerate() dan zip() tanpa range(len()).",
    brief:
      "Gunakan `enumerate(produk_warung, start=1)` di dalam list comprehension untuk menghasilkan `daftar_bernomor` berisi string `\"<nomor>. <nama>\"` (contoh `\"1. Kopi Tubruk\"`). Hindari `range(len(...))`.",
    starterCode: `daftar_bernomor = []`,
    refCode: `daftar_bernomor = [f"{idx}. {p['nama']}" for idx, p in enumerate(produk_warung, start=1)]`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "daftar_bernomor" },
      expectedOrderMatters: true,
      requiredConstructs: ["hasComprehension", "call:enumerate"],
      forbiddenConstructs: ["hasRangeLen"],
      hiddenSeeds: ["extra_rows"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["nama"],
    logicDisplay: '[f"{i}. {p[\'nama\']}" for i, p in enumerate(produk_warung, start=1)]',
    construct: "list comprehension + enumerate()",
    hint1: "Jangan memakai `range(len(...))` untuk mendapatkan nomor urut item.",
    hint2: "Gunakan `enumerate(produk_warung, start=1)` di dalam list comprehension.",
    hint3: "Struktur: [f\"{i}. {p['nama']}\" for i, p in enumerate(❬list❭, start=1)]",
    pitfall: "Pola `for i in range(len(xs)):` kurang Pythonic dan langsung terkena penalti D4.",
    usecase: "Membuat daftar bernomor menu, leaderboard, atau invoice dalam satu baris bersih.",
    deepEquation: "[f(i, x) for i, x in enumerate(xs, start=1)]   vs   range(len(xs))",
    deepConcept: "Comprehension memadatkan pola transformasi + filter menjadi ekspresi deklaratif yang cepat. `enumerate(xs, start=1)` memberi indeks tanpa mengelola `i` manual, dan `zip(a, b)` memasangkan dua iterable sejajar.",
    deepBad: "for i in range(len(produk_warung)): res.append(f'{i+1}. {produk_warung[i][\"nama\"]}')",
    deepGood: "res = [f'{i}. {p[\"nama\"]}' for i, p in enumerate(produk_warung, start=1)]",
    skillWeights: {
      corePython: 0.55,
      dataCleaning: 0.1,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.1,
      speedShortcuts: 0.15,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.comprehension", "py.enumerate_zip", "py.anti_range_len"],
    estimatedMinutes: 5,
    tags: ["Tier 2", "Comprehension", "enumerate"],
  },
  dasarNote: "Dasar: list comprehension + `enumerate(..., start=1)` tanpa `range(len())`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: memasangkan dua list sejajar memakai zip().",
      title: "Pasangkan Nama & Margin dengan zip()",
      subtitle: "Gunakan zip() dan dict comprehension untuk membangun peta nama produk ke margin.",
      brief:
        "Buat dua list terpisah: `nama_list = [p[\"nama\"] for p in produk_warung]` dan `margin_list = [p[\"harga\"] - p[\"modal\"] for p in produk_warung]`. Gabungkan keduanya memakai `zip(nama_list, margin_list)` dalam dict comprehension menjadi `peta_margin`.",
      starterCode: `nama_list = [p["nama"] for p in produk_warung]\nmargin_list = [p["harga"] - p["modal"] for p in produk_warung]\npeta_margin = {}`,
      refCode: `nama_list = [p["nama"] for p in produk_warung]
margin_list = [p["harga"] - p["modal"] for p in produk_warung]
peta_margin = {nama: margin for nama, margin in zip(nama_list, margin_list)}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "peta_margin" },
        expectedOrderMatters: false,
        requiredConstructs: ["hasComprehension", "call:zip"],
        forbiddenConstructs: ["hasRangeLen"],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama", "harga", "modal"],
      logicDisplay: "{nama: margin for nama, margin in zip(nama_list, margin_list)}",
      construct: "dict comprehension + zip()",
      hint1: "Jangan mengakses dua list pakai indeks `[i]` dari `range(len(...))`.",
      hint2: "Gunakan `zip(nama_list, margin_list)` di dalam dict comprehension `{k: v for k, v in ...}`.",
      hint3: "Struktur: peta_margin = {❬k❭: ❬v❭ for ❬k, v❭ in zip(nama_list, margin_list)}",
      pitfall: "Menggunakan `range(len(nama_list))` rentan salah indeks dan melanggar aturan PEP-8 idiomatik.",
      usecase: "Menggabungkan kolom header dan nilai hasil parsing menjadi dictionary.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: set comprehension untuk kategori unik terfilter.",
      title: "Kategori & SKU Aktif (List/Set Comprehension)",
      subtitle: "Ekstrak set kategori unik dan list kode SKU aktif dalam ekspresi ringkas.",
      brief:
        "Dari `sku_retail`, gunakan comprehension untuk menyusun `ringkasan_comp`: `kategori_aktif` (list terurut kategori unik dari SKU yang tidak `status_arsip`) dan `sku_tipis` (list terurut kode `sku` aktif dengan `stok < 10`).",
      datasetId: "toko-retail",
      starterCode: `ringkasan_comp = {}`,
      refCode: `kategori_aktif = sorted({s["kategori"] for s in sku_retail if not s["status_arsip"]})
sku_tipis = sorted([s["sku"] for s in sku_retail if not s["status_arsip"] and s["stok"] < 10])
ringkasan_comp = {
    "kategori_aktif": kategori_aktif,
    "sku_tipis": sku_tipis,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "ringkasan_comp" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasComprehension", "call:sorted"],
        forbiddenConstructs: ["hasRangeLen"],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku", "kategori", "stok", "status_arsip"],
      logicDisplay: "sorted({s['kategori'] for s in sku_retail if not s['status_arsip']})",
      construct: "set/list comprehension + if filter",
      hint1: "Pakai `{...}` untuk set comprehension agar kategori otomatis unik.",
      hint2: "Saring `not s['status_arsip']` pada kedua comprehension lalu bungkus dengan `sorted()`.",
      hint3: "Struktur: kat = sorted({❬s['kategori']❭ for s in sku_retail if ❬aktif❭})",
      pitfall: "Lupa filter `not s['status_arsip']` akan memasukkan SKU arsip ke daftar restock.",
      usecase: "Filter katalog dinamis untuk dropdown kategori & peringatan stok.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: enumerate + zip + filter sekaligus pada rekap kafe.",
      title: "Label Ranking Pesanan Lunas Kafe",
      subtitle: "Urutkan pesanan Lunas lalu buat label bernomor dengan enumerate dan zip.",
      brief:
        "Saring pesanan `\"Lunas\"` dari `pesanan_kafe`, urutkan berdasarkan netto turun (tie-break `kode_pesanan` naik). Bentuk list `label_ranking` menggunakan `enumerate(..., start=1)` dengan format `\"#<i> <kode_pesanan>: <netto>\"`.",
      datasetId: "kafe-pos",
      starterCode: `label_ranking = []`,
      refCode: `lunas = sorted(
    [o for o in pesanan_kafe if o["status"] == "Lunas"],
    key=lambda o: (-(o["qty"] * (o["harga_satuan"] - o["diskon_unit"])), o["kode_pesanan"]),
)
label_ranking = [
    f"#{idx} {o['kode_pesanan']}: {o['qty'] * (o['harga_satuan'] - o['diskon_unit'])}"
    for idx, o in enumerate(lunas, start=1)
]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "label_ranking" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasComprehension", "call:enumerate", "call:sorted"],
        forbiddenConstructs: ["hasRangeLen"],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["kode_pesanan", "qty", "harga_satuan", "diskon_unit", "status"],
      logicDisplay: "filter → sorted(-netto, kode) → enumerate(start=1)",
      construct: "comprehension + sorted + enumerate",
      hint1: "Buat list `lunas` yang sudah tersortir berdasarkan netto turun dan `kode_pesanan` naik.",
      hint2: "Gunakan `enumerate(lunas, start=1)` di dalam list comprehension untuk format `#i KODE: netto`.",
      hint3: "Struktur: [f\"#{idx} {o['kode_pesanan']}: {❬netto❭}\" for idx, o in enumerate(lunas, start=1)]",
      pitfall: "Tanpa tie-break `kode_pesanan`, urutan bisa goyah pada seed `shuffle_order`.",
      usecase: "Membuat ringkasan ranking penjualan harian untuk notifikasi WhatsApp tim.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) memulai penomoran dari {{startNum}}.",
    title: "Daftar Bernomor start={{startNum}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Buat `daftar_bernomor` memakai list comprehension dan `enumerate(produk_warung, start={{startNum}})` dengan format `\"<nomor>. <nama>\"`.",
    construct: "comprehension + enumerate(start={{startNum}})",
    targetDatasetVar: "produk_warung",
    targetColumns: ["nama"],
    pitfall: "Gunakan `start={{startNum}}`, bukan default 1.",
    usecase: "Penomoran halaman katalog berlanjut (pagination).",
    hint1: "Pass parameter `start={{startNum}}` ke `enumerate()`.",
    hint2: "Susun string dengan f-string di dalam list comprehension.",
    hint3: "Struktur: [f\"{i}. {p['nama']}\" for i, p in enumerate(produk_warung, start={{startNum}})]",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m21:${seed}`));
      const startNum = [1, 10, 101][Math.floor(rng() * 3)];
      return {
        params: { startNum },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `daftar_bernomor = []`,
        refCode: `daftar_bernomor = [f"{idx}. {p['nama']}" for idx, p in enumerate(produk_warung, start=${startNum})]`,
        logicDisplay: `enumerate(produk_warung, start=${startNum})`,
      };
    },
  },
};
