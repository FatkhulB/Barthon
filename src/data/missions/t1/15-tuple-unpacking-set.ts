import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t1m15Bundle: CompactMissionBundle = {
  def: {
    id: "t1-15-tuple-unpacking-set",
    tier: 1,
    moduleCode: "1.5",
    datasetId: "marketplace-bank",
    title: "Tuple Unpacking & Operasi Set (| & -)",
    subtitle: "Gunakan set intersection, difference, dan tuple unpacking untuk rekonsiliasi cepat.",
    brief:
      "Ekstrak `set_order` (semua `kode_order` dari `order_marketplace`) dan `set_bank` (semua `kode_referensi` dari `mutasi_bank`). Hitung list terurut (`sorted`) untuk: `cocok` (`set_order & set_bank`), `belum_cair` (`set_order - set_bank`), dan `mutasi_asing` (`set_bank - set_order`). Simpan ke dict `rekonsiliasi_set`.",
    starterCode: `rekonsiliasi_set = {}`,
    refCode: `set_order = {o["kode_order"] for o in order_marketplace}
set_bank = {m["kode_referensi"] for m in mutasi_bank}
rekonsiliasi_set = {
    "cocok": sorted(set_order & set_bank),
    "belum_cair": sorted(set_order - set_bank),
    "mutasi_asing": sorted(set_bank - set_order),
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "rekonsiliasi_set" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:sorted"],
      forbiddenConstructs: [],
      hiddenSeeds: ["duplicate_keys", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "order_marketplace",
    targetColumns: ["kode_order"],
    logicDisplay: "cocok = A & B  |  belum_cair = A - B  |  mutasi_asing = B - A",
    construct: "set & / - / sorted()",
    hint1: "Buat dua `set` unik terlebih dahulu dari `kode_order` dan `kode_referensi`.",
    hint2: "Gunakan operator himpunan `&` (irisan) dan `-` (selisih), lalu bungkus dengan `sorted()`.",
    hint3: "Struktur: cocok = sorted(❬set_order❭ & ❬set_bank❭); belum = sorted(❬set_order❭ - ❬set_bank❭)",
    pitfall: "Membandingkan dua list memakai `if x in list_lain:` di dalam loop membuat performa O(n×m) dan menyisakan duplikat.",
    usecase: "Rekonsiliasi kilat nomor invoice marketplace vs rekening koran bank.",
    deepEquation: "A ∩ B = cocok   |   A \\ B = belum cair   |   B \\ A = mutasi tak dikenal",
    deepConcept: "Tipe `set` menyimpan elemen unik dengan lookup $O(1)$. Operator `|`, `&`, `-` mengekspresikan teori himpunan secara langsung sehingga pencocokan transaksi bebas duplikat dan jauh lebih cepat dari loop list bersarang.",
    deepBad: "cocok = [x for x in list_a if x in list_b]  # O(n^2) & duplikat",
    deepGood: "cocok = sorted(set(list_a) & set(list_b))  # O(n) & unik",
    skillWeights: {
      corePython: 0.55,
      dataCleaning: 0.15,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.15,
      speedShortcuts: 0.1,
      automationEtl: 0.0,
    },
    conceptKeys: ["py.set_ops", "py.tuple_unpacking", "py.reconciliation_basics"],
    estimatedMinutes: 5,
    tags: ["Tier 1", "Set", "Tuple"],
  },
  dasarNote: "Dasar: operasi himpunan `&` dan `-` serta pengurutan deterministik.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: union dan difference produk terjual vs katalog warung.",
      title: "Produk Terjual vs Belum Terjual (Set Difference)",
      subtitle: "Temukan id produk katalog yang sudah laku dan yang belum pernah terjual.",
      brief:
        "Buat `id_katalog` dari `produk_warung` dan `id_terjual` dari `transaksi_warung`. Simpan ke `cek_laku` berisi list terurut `terjual` (`id_katalog & id_terjual`), `belum_laku` (`id_katalog - id_terjual`), dan `total_unik` (`len(id_katalog | id_terjual)`).",
      datasetId: "warung-kas",
      starterCode: `cek_laku = {}`,
      refCode: `id_katalog = {p["id"] for p in produk_warung}
id_terjual = {t["produk_id"] for t in transaksi_warung}
cek_laku = {
    "terjual": sorted(id_katalog & id_terjual),
    "belum_laku": sorted(id_katalog - id_terjual),
    "total_unik": len(id_katalog | id_terjual),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "cek_laku" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted", "call:len"],
        forbiddenConstructs: [],
        hiddenSeeds: ["duplicate_keys", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["id"],
      logicDisplay: "terjual = A & B  |  belum = A - B  |  unik = len(A | B)",
      construct: "set | & -",
      hint1: "Buat set `id_katalog` dan set `id_terjual` dari masing-masing list.",
      hint2: "Gunakan `&`, `-`, dan `|` untuk menghitung irisan, selisih, dan gabungan.",
      hint3: "Struktur: terjual = sorted(❬A❭ & ❬B❭); belum = sorted(❬A❭ - ❬B❭); total = len(❬A❭ | ❬B❭)",
      pitfall: "Tanpa `sorted()`, urutan elemen `set` bersifat tidak deterministik.",
      usecase: "Deteksi *dead stock* (barang katalog yang belum pernah keluar).",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: tuple unpacking untuk merangkum baris retur & faktur.",
      title: "Tuple Unpacking Pasangan (SKU, Qty) Retail",
      subtitle: "Ekstrak pasangan tuple lalu bongkar langsung di loop for.",
      brief:
        "Buat list tuple `pasangan = [(f[\"sku_id\"], f[\"qty\"]) for f in faktur_retail]`. Lakukan *tuple unpacking* `for sku_id, qty in pasangan:` untuk menghitung `sku_unik` (sorted) dan `total_qty`. Cari juga `sku_diretur` (`{r[\"sku_id\"] for r in retur_retail if r[\"sku_id\"] is not None}`). Simpan ke `audit_sku` dengan kunci `sku_terjual`, `sku_diretur`, `sku_aman` (`sku_terjual - sku_diretur`), dan `total_qty`.",
      datasetId: "toko-retail",
      starterCode: `audit_sku = {}`,
      refCode: `pasangan = [(f["sku_id"], f["qty"]) for f in faktur_retail]
sku_terjual_set = set()
total_qty = 0
for sku_id, qty in pasangan:
    sku_terjual_set.add(sku_id)
    total_qty += qty
sku_diretur_set = {r["sku_id"] for r in retur_retail if r["sku_id"] is not None}
audit_sku = {
    "sku_terjual": sorted(sku_terjual_set),
    "sku_diretur": sorted(sku_diretur_set),
    "sku_aman": sorted(sku_terjual_set - sku_diretur_set),
    "total_qty": total_qty,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "audit_sku" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["duplicate_keys", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["sku_id", "qty"],
      logicDisplay: "for sku_id, qty in pasangan: ...  |  aman = terjual - diretur",
      construct: "tuple unpacking + set difference",
      hint1: "Bongkar `(sku_id, qty)` langsung pada header `for`.",
      hint2: "Filter `r['sku_id'] is not None` saat membentuk set retur agar `sorted()` tidak error.",
      hint3: "Struktur: for ❬a, b❭ in pasangan: ...; retur = {r['sku_id'] for r in retur_retail if ❬not None❭}",
      pitfall: "Jika `None` masuk ke `set` lalu dipanggil `sorted()`, Python memicu `TypeError`.",
      usecase: "Memantau SKU bebas komplain vs SKU yang pernah diretur pelanggan.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: symmetric difference ^ untuk mencari ketidaksesuaian stok.",
      title: "Barang Gudang vs Mutasi Stok (Symmetric Diff)",
      subtitle: "Gunakan tuple unpacking dan operasi himpunan lengkap untuk audit gudang.",
      brief:
        "Bentuk set `master_id = {b[\"id\"] for b in barang_gudang}` dan `mutasi_id = {m[\"barang_id\"] for m in mutasi_stok}`. Hitung `aktif_keduanya` (`&`), `tanpa_mutasi` (`master - mutasi`), dan `beda_simetris` (`^`). Simpan ketiga list terurut ke dict `audit_gudang`.",
      datasetId: "gudang-stok",
      starterCode: `audit_gudang = {}`,
      refCode: `master_id = {b["id"] for b in barang_gudang}
mutasi_id = {m["barang_id"] for m in mutasi_stok}
audit_gudang = {
    "aktif_keduanya": sorted(master_id & mutasi_id),
    "tanpa_mutasi": sorted(master_id - mutasi_id),
    "beda_simetris": sorted(master_id ^ mutasi_id),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "audit_gudang" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["duplicate_keys", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "barang_gudang",
      targetColumns: ["id"],
      logicDisplay: "A & B (irisan)  |  A - B (selisih)  |  A ^ B (beda simetris)",
      construct: "set & / - / ^",
      hint1: "Bentuk dua set ID dari master barang dan riwayat mutasi stok.",
      hint2: "Gunakan `^` untuk menemukan elemen yang hanya muncul di salah satu himpunan.",
      hint3: "Struktur: beda_simetris = sorted(❬master_id❭ ^ ❬mutasi_id❭)",
      pitfall: "Operasi `^` sama dengan `(A - B) | (B - A)`, bukan sekadar `A - B`.",
      usecase: "Stock opname digital antara katalog gudang dan kartu mutasi.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) memeriksa irisan/selisih himpunan transaksi.",
    title: "Rekonsiliasi Set (Dinamis #{{seedTag}})",
    brief:
      "Dataset marketplace diacak ({{seedTag}}). Hitung list terurut `cocok`, `belum_cair`, dan `mutasi_asing` dari `order_marketplace` dan `mutasi_bank`, simpan ke `rekonsiliasi_set`.",
    construct: "set & / - / sorted()",
    targetDatasetVar: "order_marketplace",
    targetColumns: ["kode_order"],
    pitfall: "Selalu bungkus hasil set dengan `sorted()` agar deterministik.",
    usecase: "Rekonsiliasi otomatis harian.",
    hint1: "Gunakan set comprehension untuk `kode_order` dan `kode_referensi`.",
    hint2: "Terapkan operator `&` dan `-` lalu `sorted()`.",
    hint3: "Struktur: cocok = sorted(❬A❭ & ❬B❭); belum = sorted(❬A❭ - ❬B❭)",
    buildVariant: (seed, baseDataset) => {
      const ds = buildMutatedListDataset(baseDataset, seed);
      return {
        params: {},
        datasetOverride: ds,
        starterCode: `rekonsiliasi_set = {}`,
        refCode: `set_order = {o["kode_order"] for o in order_marketplace}
set_bank = {m["kode_referensi"] for m in mutasi_bank}
rekonsiliasi_set = {
    "cocok": sorted(set_order & set_bank),
    "belum_cair": sorted(set_order - set_bank),
    "mutasi_asing": sorted(set_bank - set_order),
}`,
        logicDisplay: "cocok = A & B  |  belum_cair = A - B  |  mutasi_asing = B - A",
      };
    },
  },
};
