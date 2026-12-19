import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t2m27Bundle: CompactMissionBundle = {
  def: {
    id: "t2-27-boss-rekonsiliasi-marketplace",
    tier: 2,
    moduleCode: "2.7",
    isBoss: true,
    datasetId: "marketplace-bank",
    title: "Boss 2: Rekonsiliasi Marketplace vs Mutasi Bank",
    subtitle: "Pre-agregasi mutasi bank anti fan-out, bersihkan kode referensi, dan klasifikasi status cair.",
    brief:
      "Bangun rekonsiliasi `laporan_rekon` dari `order_marketplace` dan `mutasi_bank`. Normalisasi semua kode dengan `.strip().upper()`. Pre-agregasi `nominal_cair` di `mutasi_bank` per `kode_referensi` (anti fan-out!). Untuk tiap order (urut `kode_order`), hitung `harapan_cair = nilai_tagihan - biaya_admin`, `selisih = cair_aktual - harapan_cair`, dan status: belum ada di bank → `\"BELUM_CAIR\"`, `selisih == 0` → `\"COCOK\"`, selain itu → `\"SELISIH\"`. Simpan `detail` dan `mutasi_asing` (list terurut kode bank yang tak ada di order).",
    starterCode: `laporan_rekon = {}`,
    refCode: `bank_agg = {}
for m in mutasi_bank:
    ref = m["kode_referensi"].strip().upper()
    bank_agg[ref] = bank_agg.get(ref, 0) + m["nominal_cair"]

order_codes = set()
detail = []
for o in sorted(order_marketplace, key=lambda x: x["kode_order"].strip().upper()):
    kode = o["kode_order"].strip().upper()
    order_codes.add(kode)
    harapan = o["nilai_tagihan"] - o["biaya_admin"]
    if kode not in bank_agg:
        status = "BELUM_CAIR"
        aktual = 0
        selisih = -harapan
    else:
        aktual = bank_agg[kode]
        selisih = aktual - harapan
        status = "COCOK" if selisih == 0 else "SELISIH"
    detail.append({
        "kode_order": kode,
        "harapan_cair": harapan,
        "cair_aktual": aktual,
        "selisih": selisih,
        "status": status,
    })

mutasi_asing = sorted(set(bank_agg.keys()) - order_codes)
laporan_rekon = {
    "detail": detail,
    "mutasi_asing": mutasi_asing,
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "laporan_rekon" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:get", "call:strip", "call:sorted"],
      forbiddenConstructs: ["hasRangeLen"],
      hiddenSeeds: ["fanout", "dirty_text", "shuffle_order"],
      targetAttempts: 5,
    },
    targetDatasetVar: "order_marketplace",
    targetColumns: ["kode_order", "nilai_tagihan", "biaya_admin"],
    logicDisplay: "bank_agg (pre-agg) → join O(1) order → status {COCOK, SELISIH, BELUM_CAIR}",
    construct: "Boss Tier 2 anti fan-out rekonsiliasi",
    hint1: "Jangan langsung join baris mentah `mutasi_bank`; jumlahkan dulu `nominal_cair` per `kode_referensi`.",
    hint2: "Bersihkan kode dengan `.strip().upper()` agar tahan seed `dirty_text`, lalu gunakan set difference untuk `mutasi_asing`.",
    hint3: "Struktur: bank_agg[ref] = bank_agg.get(ref, 0) + m['nominal_cair']; lalu bandingkan `aktual - (tagihan - admin)`",
    pitfall: "Menimpa `bank_agg[ref] = m['nominal_cair']` akan menghilangkan pembayaran ganda pada seed `fanout`!",
    usecase: "Rekonsiliasi harian otomatis tim finance e-commerce lintas Tokopedia, Shopee, dan Lazada.",
    deepEquation: "selisih = Σ(mutasi_bank[ref]) − (nilai_tagihan − biaya_admin)",
    deepConcept: "Boss Tier 2 menggabungkan string normalization, hash join $O(1)$, pre-agregasi anti fan-out, dan set difference. Inilah pola nyata paling sering dipakai dalam rekonsiliasi keuangan.",
    deepBad: "bank_map = {m['kode_referensi']: m['nominal_cair'] for m in mutasi_bank}  # menimpa duplikat!",
    deepGood: "bank_agg[ref] = bank_agg.get(ref, 0) + m['nominal_cair']  # aman terhadap fan-out!",
    skillWeights: {
      corePython: 0.3,
      dataCleaning: 0.25,
      pandasAnalytics: 0.1,
      architecturePerformance: 0.15,
      speedShortcuts: 0.05,
      automationEtl: 0.15,
    },
    conceptKeys: ["py.boss_t2", "py.reconciliation_fanout", "py.hash_join_o1"],
    estimatedMinutes: 14,
    tags: ["Boss", "Tier 2", "Rekonsiliasi"],
  },
  dasarNote: "Dasar: rekonsiliasi penuh dengan pre-agregasi bank dan normalisasi kode.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: rekap total nilai tagihan, admin, dan cair per platform.",
      title: "Ringkasan Settlement per Platform Marketplace",
      subtitle: "Kelompokkan omzet tagihan dan biaya admin per platform yang dinormalisasi.",
      brief:
        "Iterasi `order_marketplace`. Bersihkan `platform` dengan `.strip().title()` dan akumulasikan `nilai_bersih` (`nilai_tagihan - biaya_admin`) ke dalam dict `bersih_per_platform` memakai `.get()`.",
      starterCode: `bersih_per_platform = {}`,
      refCode: `bersih_per_platform = {}
for o in order_marketplace:
    plat = o["platform"].strip().title()
    bersih = o["nilai_tagihan"] - o["biaya_admin"]
    bersih_per_platform[plat] = bersih_per_platform.get(plat, 0) + bersih`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "bersih_per_platform" },
        expectedOrderMatters: false,
        requiredConstructs: ["call:get", "call:strip"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "order_marketplace",
      targetColumns: ["platform", "nilai_tagihan", "biaya_admin"],
      logicDisplay: "acc[plat.strip().title()] += tagihan - admin",
      construct: "str.strip().title() + dict.get()",
      hint1: "Bersihkan `platform` dengan `.strip().title()` agar tahan `dirty_text`.",
      hint2: "Gunakan `.get(plat, 0)` untuk menjumlahkan nilai bersih.",
      hint3: "Struktur: plat = o['platform'].strip().title(); acc[plat] = acc.get(plat, 0) + ❬bersih❭",
      pitfall: "Tanpa `.strip().title()`, `' shopee '` dan `'Shopee'` terpisah menjadi dua kunci.",
      usecase: "Dashboard margin bersih per kanal marketplace.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: audit stok gudang dengan pre-agregasi mutasi MASUK vs KELUAR.",
      title: "Rekonsiliasi Kartu Stok Gudang (Anti Fan-Out)",
      subtitle: "Hitung total MASUK dan KELUAR per barang_id tanpa menggandakan baris.",
      brief:
        "Pre-agregasi `mutasi_stok` ke `masuk_map` dan `keluar_map` berdasarkan `barang_id` (normalisasi `tipe` dengan `.strip().upper()`). Untuk tiap barang di `barang_gudang` (urut `kode_barang`), susun list `rekap_mutasi` berisi `{kode_barang, total_masuk, total_keluar, net_mutasi}`.",
      datasetId: "gudang-stok",
      starterCode: `rekap_mutasi = []`,
      refCode: `masuk_map = {}
keluar_map = {}
for m in mutasi_stok:
    bid = m["barang_id"]
    tipe = m["tipe"].strip().upper()
    if tipe == "MASUK":
        masuk_map[bid] = masuk_map.get(bid, 0) + m["qty"]
    elif tipe == "KELUAR":
        keluar_map[bid] = keluar_map.get(bid, 0) + m["qty"]

rekap_mutasi = [
    {
        "kode_barang": b["kode_barang"].strip().upper(),
        "total_masuk": masuk_map.get(b["id"], 0),
        "total_keluar": keluar_map.get(b["id"], 0),
        "net_mutasi": masuk_map.get(b["id"], 0) - keluar_map.get(b["id"], 0),
    }
    for b in sorted(barang_gudang, key=lambda x: x["kode_barang"].strip().upper())
]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "rekap_mutasi" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:get", "call:strip", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["fanout", "dirty_text", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "barang_gudang",
      targetColumns: ["id", "kode_barang"],
      logicDisplay: "net = sum(MASUK) - sum(KELUAR) per barang_id",
      construct: "pre-agg dict + strip + sorted",
      hint1: "Pisahkan akumulasi `MASUK` dan `KELUAR` ke dua dict sebelum membangun hasil.",
      hint2: "Normalisasi `tipe` memakai `.strip().upper()` agar kebal seed `dirty_text`.",
      hint3: "Struktur: masuk_map[bid] = masuk_map.get(bid, 0) + m['qty']; net = masuk - keluar",
      pitfall: "Tidak memakai `.get(bid, 0)` saat membaca akan gagal pada barang tanpa mutasi.",
      usecase: "Rekonsiliasi kartu stok gudang harian.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: rekonsiliasi invoice + selisih hari bayar.",
      title: "Laporan Rekonsiliasi & KPI Selisih Bank",
      subtitle: "Ringkas jumlah order cocok, selisih, belum cair, dan total nominal selisih.",
      brief:
        "Seperti Boss 2, pre-agregasi `mutasi_bank` per `kode_referensi` bersih. Susun dict `kpi_rekon` berisi `jumlah_cocok`, `jumlah_selisih`, `jumlah_belum_cair`, `total_nominal_asing` (jumlah `nominal_cair` kode yang tidak ada di `order_marketplace`).",
      starterCode: `kpi_rekon = {}`,
      refCode: `bank_agg = {}
for m in mutasi_bank:
    ref = m["kode_referensi"].strip().upper()
    bank_agg[ref] = bank_agg.get(ref, 0) + m["nominal_cair"]

order_codes = set()
cocok = 0
selisih_cnt = 0
belum = 0
for o in order_marketplace:
    kode = o["kode_order"].strip().upper()
    order_codes.add(kode)
    harapan = o["nilai_tagihan"] - o["biaya_admin"]
    if kode not in bank_agg:
        belum += 1
    elif bank_agg[kode] == harapan:
        cocok += 1
    else:
        selisih_cnt += 1

total_asing = sum(val for k, val in bank_agg.items() if k not in order_codes)
kpi_rekon = {
    "jumlah_cocok": cocok,
    "jumlah_selisih": selisih_cnt,
    "jumlah_belum_cair": belum,
    "total_nominal_asing": total_asing,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "kpi_rekon" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:get", "call:strip"],
        forbiddenConstructs: [],
        hiddenSeeds: ["fanout", "dirty_text", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "order_marketplace",
      targetColumns: ["kode_order", "nilai_tagihan", "biaya_admin"],
      logicDisplay: "KPI count(COCOK/SELISIH/BELUM) + sum(asing)",
      construct: "Boss Tier 2 KPI aggregation",
      hint1: "Pre-agregasi `mutasi_bank` dengan `bank_agg.get(ref, 0) + nominal`.",
      hint2: "Jumlahkan nominal di `bank_agg` yang kuncinya tidak ada di `order_codes`.",
      hint3: "Struktur: total_asing = sum(val for k, val in bank_agg.items() if k not in order_codes)",
      pitfall: "Lupa menormalisasi kode dengan `.strip().upper()` membuat order cocok terbaca `BELUM_CAIR`.",
      usecase: "Ringkasan eksekutif penutupan buku harian tim Finance.",
    },
  ],
  dynamic: {
    note: "Skenario Boss 2 dinamis ({{seedTag}}) dengan toleransi selisih Rp {{tol}}.",
    title: "Rekonsiliasi Toleransi Rp {{tol}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset marketplace diacak ({{seedTag}}). Jalankan rekonsiliasi Boss 2 dengan aturan `COCOK` apabila `abs(selisih) <= {{tol}}`. Simpan ke `laporan_rekon`.",
    construct: "Boss Tier 2 + toleransi abs()",
    targetDatasetVar: "order_marketplace",
    targetColumns: ["kode_order", "nilai_tagihan", "biaya_admin"],
    pitfall: "Gunakan toleransi `abs(selisih) <= {{tol}}` sesuai soal.",
    usecase: "Rekonsiliasi dengan toleransi pembulatan biaya admin bank.",
    hint1: "Pre-agregasi `mutasi_bank` per `kode_referensi`.",
    hint2: "Bandingkan `abs(selisih) <= {{tol}}` untuk menentukan status `COCOK`.",
    hint3: "Struktur: status = 'COCOK' if abs(selisih) <= {{tol}} else 'SELISIH'",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m27:${seed}`));
      const tol = [0, 1000, 10000][Math.floor(rng() * 3)];
      return {
        params: { tol },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `laporan_rekon = {}`,
        refCode: `bank_agg = {}
for m in mutasi_bank:
    ref = m["kode_referensi"].strip().upper()
    bank_agg[ref] = bank_agg.get(ref, 0) + m["nominal_cair"]

order_codes = set()
detail = []
for o in sorted(order_marketplace, key=lambda x: x["kode_order"].strip().upper()):
    kode = o["kode_order"].strip().upper()
    order_codes.add(kode)
    harapan = o["nilai_tagihan"] - o["biaya_admin"]
    if kode not in bank_agg:
        status = "BELUM_CAIR"
        aktual = 0
        selisih = -harapan
    else:
        aktual = bank_agg[kode]
        selisih = aktual - harapan
        status = "COCOK" if abs(selisih) <= ${tol} else "SELISIH"
    detail.append({
        "kode_order": kode,
        "harapan_cair": harapan,
        "cair_aktual": aktual,
        "selisih": selisih,
        "status": status,
    })

mutasi_asing = sorted(set(bank_agg.keys()) - order_codes)
laporan_rekon = {
    "detail": detail,
    "mutasi_asing": mutasi_asing,
}`,
        logicDisplay: `status = 'COCOK' if abs(selisih) <= ${tol} else 'SELISIH'`,
      };
    },
  },
};
