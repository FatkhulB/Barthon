import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t1m17Bundle: CompactMissionBundle = {
  def: {
    id: "t1-17-boss-kas-kecil-kafe",
    tier: 1,
    moduleCode: "1.7",
    isBoss: true,
    datasetId: "kafe-pos",
    title: "Boss 1: Laporan Kas Kecil & Rekap Harian Kafe",
    subtitle: "Gabungkan Decimal, is None, dict lookup, sorted(), dan set untuk laporan tutup buku kafe.",
    brief:
      "Bangun laporan tutup buku `laporan_kafe` dari `cabang_kafe`, `menu_kafe`, dan `pesanan_kafe`: hitung `jumlah_lunas`, `jumlah_batal`, `omzet_lunas` (Decimal → `int`), `ppn_11` (`ROUND_HALF_UP` dari `omzet_lunas`), `omzet_per_kota` (dict), `kota_aktif` (sorted list), dan `tanpa_promo` (jumlah pesanan Lunas dengan `kode_promo is None`).",
    starterCode: `from decimal import Decimal, ROUND_HALF_UP\nlaporan_kafe = {}`,
    refCode: `from decimal import Decimal, ROUND_HALF_UP
kota_map = {c["id"]: c["kota"] for c in cabang_kafe}
jumlah_lunas = 0
jumlah_batal = 0
tanpa_promo = 0
omzet_dec = Decimal("0")
omzet_per_kota = {}
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        jumlah_lunas += 1
        netto_dec = Decimal(str(o["qty"])) * (Decimal(str(o["harga_satuan"])) - Decimal(str(o["diskon_unit"])))
        omzet_dec += netto_dec
        kota = kota_map[o["cabang_id"]]
        omzet_per_kota[kota] = omzet_per_kota.get(kota, 0) + int(netto_dec)
        if o["kode_promo"] is None or not str(o["kode_promo"]).strip():
            tanpa_promo += 1
    else:
        jumlah_batal += 1
ppn_dec = (omzet_dec * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
laporan_kafe = {
    "jumlah_lunas": jumlah_lunas,
    "jumlah_batal": jumlah_batal,
    "omzet_lunas": int(omzet_dec),
    "ppn_11": int(ppn_dec),
    "omzet_per_kota": omzet_per_kota,
    "kota_aktif": sorted(omzet_per_kota.keys()),
    "tanpa_promo": tanpa_promo,
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "laporan_kafe" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:decimal", "call:Decimal", "call:get", "call:sorted"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 4,
    },
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status", "kode_promo"],
    logicDisplay: "join kota_map + filter Lunas + Decimal PPN + dict.get() + sorted()",
    construct: "Boss Tier 1 integrasi lengkap",
    hint1: "Pecah tugas menjadi peta `kota_map`, satu loop agregasi pesanan Lunas/Batal, lalu perhitungan PPN Decimal di luar loop.",
    hint2: "Gunakan `is None` untuk `kode_promo`, `dict.get()` untuk `omzet_per_kota`, dan `sorted()` untuk `kota_aktif`.",
    hint3: "Struktur: kota_map = {...}; for o in pesanan_kafe: if ❬lunas❭: ❬update Decimal, kota, promo❭; ppn = (omzet_dec * Decimal('0.11')).quantize(...)",
    pitfall: "Jangan pakai `== None` pada `kode_promo` dan pastikan `omzet_dec` memakai `Decimal` sejak dalam loop.",
    usecase: "Laporan tutup kasir harian yang dikirim ke pemilik jaringan kafe.",
    deepEquation: "Rekap = Join(O(1)) + Filter(Lunas) + Decimal(PPN) + GroupBy(dict.get)",
    deepConcept: "Boss Tier 1 menyatukan seluruh fondasi struktur data Python: presisi `Decimal`, keamanan `is None`, efisiensi `dict` lookup, agregasi `.get()`, dan keteraturan `sorted()`.",
    deepBad: "Loop bersarang O(n*m), float PPN, == None, dan output tanpa urutan pasti.",
    deepGood: "Satu lintasan O(n) dengan lookup dict, Decimal ROUND_HALF_UP, dan is None.",
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.15,
      pandasAnalytics: 0.15,
      architecturePerformance: 0.1,
      speedShortcuts: 0.1,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.boss_t1", "py.decimal_exact", "py.dict_get", "py.none_identity"],
    estimatedMinutes: 12,
    tags: ["Boss", "Tier 1", "Kafe POS"],
  },
  dasarNote: "Dasar: integrasi seluruh konsep Tier 1 pada laporan tutup buku kafe.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: rekap kas harian per kasir warung dengan Decimal.",
      title: "Laporan Kas Kecil Warung per Kasir",
      subtitle: "Rekap omzet, PPN 11%, dan jumlah transaksi tanpa catatan per kasir.",
      brief:
        "Buat `harga_map` dari `produk_warung`. Iterasi `transaksi_warung` dan susun `rekap_kas_warung` berisi `total_omzet`, `ppn_11` (Decimal ROUND_HALF_UP), `tanpa_catatan` (`catatan is None`), dan `omzet_per_kasir` (dict.get).",
      datasetId: "warung-kas",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\nrekap_kas_warung = {}`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
harga_map = {p["id"]: p["harga"] for p in produk_warung}
total_dec = Decimal("0")
tanpa_catatan = 0
omzet_per_kasir = {}
for t in transaksi_warung:
    netto = Decimal(str(t["qty"])) * (Decimal(str(harga_map[t["produk_id"]])) - Decimal(str(t["diskon_unit"])))
    total_dec += netto
    k = t["kasir"]
    omzet_per_kasir[k] = omzet_per_kasir.get(k, 0) + int(netto)
    if t["catatan"] is None or not str(t["catatan"]).strip():
        tanpa_catatan += 1
ppn_dec = (total_dec * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
rekap_kas_warung = {
    "total_omzet": int(total_dec),
    "ppn_11": int(ppn_dec),
    "tanpa_catatan": tanpa_catatan,
    "omzet_per_kasir": omzet_per_kasir,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "rekap_kas_warung" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "call:get"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "transaksi_warung",
      targetColumns: ["produk_id", "qty", "diskon_unit", "kasir", "catatan"],
      logicDisplay: "join harga_map + Decimal PPN + dict.get(kasir) + is None",
      construct: "Decimal + dict.get + is None",
      hint1: "Bangun `harga_map` dari `produk_warung`.",
      hint2: "Akumulasikan omzet dalam `Decimal` dan hitung PPN dengan `ROUND_HALF_UP`.",
      hint3: "Struktur: harga_map = {...}; for t in transaksi_warung: ❬update total_dec, omzet_per_kasir, tanpa_catatan❭",
      pitfall: "Jangan lupa mengalikan `qty` dengan `(harga - diskon_unit)`.",
      usecase: "Tutup kasir warung per shift dan perhitungan kewajiban PPN.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: audit stok minimum & set barang bermutasi gudang.",
      title: "Laporan Operasional Gudang & Restock",
      subtitle: "Gabungkan dict pemasok, set barang aktif, dan daftar restock terurut.",
      brief:
        "Buat `pemasok_map` (`id -> nama_pemasok`) dan set `barang_bermutasi`. Iterasi `barang_gudang` untuk menyusun `laporan_gudang`: `perlu_restock` (list kode barang terurut dengan `stok_aktual < stok_minimum`), `nilai_aset_stok` (`sum(stok_aktual * harga_beli)`), dan `jumlah_per_pemasok` (dict nama pemasok -> jumlah SKU).",
      datasetId: "gudang-stok",
      starterCode: `laporan_gudang = {}`,
      refCode: `pemasok_map = {p["id"]: p["nama_pemasok"] for p in pemasok}
barang_bermutasi = {m["barang_id"] for m in mutasi_stok}
perlu_restock = []
nilai_aset_stok = 0
jumlah_per_pemasok = {}
for b in barang_gudang:
    nilai_aset_stok += b["stok_aktual"] * b["harga_beli"]
    if b["stok_aktual"] < b["stok_minimum"]:
        perlu_restock.append(b["kode_barang"])
    nm = pemasok_map[b["pemasok_id"]]
    jumlah_per_pemasok[nm] = jumlah_per_pemasok.get(nm, 0) + 1
laporan_gudang = {
    "perlu_restock": sorted(perlu_restock),
    "nilai_aset_stok": nilai_aset_stok,
    "jumlah_per_pemasok": jumlah_per_pemasok,
    "id_bermutasi": sorted(barang_bermutasi),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "laporan_gudang" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:get", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "barang_gudang",
      targetColumns: ["kode_barang", "pemasok_id", "stok_aktual", "stok_minimum", "harga_beli"],
      logicDisplay: "restock = sorted([b['kode_barang'] where stok < min])",
      construct: "dict.get + set + sorted",
      hint1: "Buat peta pemasok dan set `id` barang yang muncul di `mutasi_stok`.",
      hint2: "Urutkan `perlu_restock` dan `id_bermutasi` dengan `sorted()`.",
      hint3: "Struktur: for b in barang_gudang: ❬cek stok < min, hitung aset, increment pemasok❭",
      pitfall: "Tanpa `sorted()`, hasil gagal pada seed `shuffle_order`.",
      usecase: "Ringkasan pagi tim logistik untuk pengajuan PO restock.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: laporan keuangan gabungan retail (faktur, SKU, retur).",
      title: "Ringkasan Keuangan Retail & Retur",
      subtitle: "Rekonsiliasi faktur, lookup SKU, dan himpunan SKU diretur dalam satu laporan.",
      brief:
        "Dari `sku_retail`, `faktur_retail`, dan `retur_retail`, susun `laporan_retail`: `total_dpp` (Decimal → int, setelah diskon persen), `total_ppn` (11% ROUND_HALF_UP), `sku_diretur` (sorted list `sku_id` non-None), dan `qty_per_faktur` (dict `no_faktur -> qty`).",
      datasetId: "toko-retail",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\nlaporan_retail = {}`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
harga_map = {s["id"]: Decimal(str(s["harga_jual"])) for s in sku_retail}
total_dpp = Decimal("0")
qty_per_faktur = {}
for f in faktur_retail:
    bruto = Decimal(str(f["qty"])) * harga_map[f["sku_id"]]
    pot = (bruto * Decimal(str(f["diskon_pct"])) / Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    total_dpp += bruto - pot
    qty_per_faktur[f["no_faktur"]] = qty_per_faktur.get(f["no_faktur"], 0) + f["qty"]
total_ppn = (total_dpp * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
sku_diretur = sorted({r["sku_id"] for r in retur_retail if r["sku_id"] is not None})
laporan_retail = {
    "total_dpp": int(total_dpp),
    "total_ppn": int(total_ppn),
    "sku_diretur": sku_diretur,
    "qty_per_faktur": qty_per_faktur,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "laporan_retail" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "call:get", "call:sorted"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["no_faktur", "sku_id", "qty", "diskon_pct"],
      logicDisplay: "dpp = Σ(bruto - diskon) Decimal  |  ppn = 11% ROUND_HALF_UP",
      construct: "Decimal + dict.get + set + is not None",
      hint1: "Pastikan `r['sku_id'] is not None` disaring sebelum masuk `sorted()`.",
      hint2: "Bulatkan tiap potongan faktur dan PPN akhir memakai `ROUND_HALF_UP`.",
      hint3: "Struktur: harga_map = {...}; for f in faktur_retail: ❬hitung dpp & qty_per_faktur❭",
      pitfall: "Menggunakan float untuk diskon persen menyebabkan selisih pembulatan pajak.",
      usecase: "Closing laporan penjualan & retur toko retail akhir bulan.",
    },
  ],
  dynamic: {
    note: "Skenario Boss 1 dinamis ({{seedTag}}) dengan tarif PPN {{tarifPct}}%.",
    title: "Laporan Kas Kecil Kafe — PPN {{tarifPct}}% (Dinamis #{{seedTag}})",
    brief:
      "Dataset kafe diacak ({{seedTag}}). Susun `laporan_kafe` seperti misi Boss 1 namun gunakan tarif PPN {{tarifPct}}%.",
    construct: "Boss Tier 1 + Decimal",
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status", "kode_promo"],
    pitfall: "Gunakan tarif {{tarifPct}}% (`Decimal('{{tarifDec}}')`) sesuai soal.",
    usecase: "Penyesuaian tutup buku otomatis saat tarif pajak berubah.",
    hint1: "Pakai struktur Boss 1 dengan `kota_map` dan `Decimal`.",
    hint2: "Ganti pengali pajak menjadi `Decimal('{{tarifDec}}')`.",
    hint3: "Struktur: ppn_dec = (omzet_dec * Decimal('{{tarifDec}}')).quantize(Decimal('1'), rounding=ROUND_HALF_UP)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m17:${seed}`));
      const tarifPct = [10, 11, 12][Math.floor(rng() * 3)];
      const tarifDec = `0.${tarifPct}`;
      return {
        params: { tarifPct, tarifDec },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from decimal import Decimal, ROUND_HALF_UP\nlaporan_kafe = {}`,
        refCode: `from decimal import Decimal, ROUND_HALF_UP
kota_map = {c["id"]: c["kota"] for c in cabang_kafe}
jumlah_lunas = 0
jumlah_batal = 0
tanpa_promo = 0
omzet_dec = Decimal("0")
omzet_per_kota = {}
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        jumlah_lunas += 1
        netto_dec = Decimal(str(o["qty"])) * (Decimal(str(o["harga_satuan"])) - Decimal(str(o["diskon_unit"])))
        omzet_dec += netto_dec
        kota = kota_map[o["cabang_id"]]
        omzet_per_kota[kota] = omzet_per_kota.get(kota, 0) + int(netto_dec)
        if o["kode_promo"] is None or not str(o["kode_promo"]).strip():
            tanpa_promo += 1
    else:
        jumlah_batal += 1
ppn_dec = (omzet_dec * Decimal("${tarifDec}")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
laporan_kafe = {
    "jumlah_lunas": jumlah_lunas,
    "jumlah_batal": jumlah_batal,
    "omzet_lunas": int(omzet_dec),
    "ppn_11": int(ppn_dec),
    "omzet_per_kota": omzet_per_kota,
    "kota_aktif": sorted(omzet_per_kota.keys()),
    "tanpa_promo": tanpa_promo,
}`,
        logicDisplay: `ppn = round_half_up(omzet_dec * Decimal('${tarifDec}'))`,
      };
    },
  },
};
