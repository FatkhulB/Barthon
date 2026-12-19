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

export const t2m22Bundle: CompactMissionBundle = {
  def: {
    id: "t2-22-pembersihan-teks-str",
    tier: 2,
    moduleCode: "2.2",
    datasetId: "gudang-stok",
    title: "Pembersihan Teks Forensik (str)",
    subtitle: "Normalisasi spasi, kapitalisasi, dan awalan string dengan .strip(), .title(), .replace(), removeprefix().",
    brief:
      "Iterasi `pemasok`. Bersihkan `nama_pemasok` dengan `.strip().title()` dan `kota` dengan `.strip().upper()` (jika `None`, ganti `\"-\"`). Simpan hasilnya ke list `kontak_bersih` berisi dict `{\"nama\": ..., \"kota\": ...}`.",
    starterCode: `kontak_bersih = []`,
    refCode: `kontak_bersih = [
    {
        "nama": p["nama_pemasok"].strip().title() if p["nama_pemasok"] is not None else "-",
        "kota": p["kota"].strip().upper() if p["kota"] is not None else "-",
    }
    for p in pemasok
]`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "kontak_bersih" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:strip"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["dirty_text", "none_nan"],
      targetAttempts: 3,
    },
    targetDatasetVar: "pemasok",
    targetColumns: ["nama_pemasok", "kota"],
    logicDisplay: "nama = s.strip().title()  |  kota = s.strip().upper()",
    construct: "str.strip() / .title() / .upper()",
    hint1: "Terapkan `.strip()` agar kebal terhadap spasi kotor pada seed `dirty_text`.",
    hint2: "Gunakan `.title()` untuk nama pemasok, `.upper()` untuk kota, dan `is not None` untuk menjaga seed `none_nan`.",
    hint3: "Struktur: 'nama': p['nama_pemasok'].strip().title() if ❬not None❭ else '-'",
    pitfall: "Tanpa `.strip()` dan normalisasi huruf besar/kecil, teks kotor langsung gagal mencocokkan referensi.",
    usecase: "Membersihkan master data vendor dari input form atau ekspor Excel berantakan.",
    deepEquation: "s.strip() → buang spasi tepi  |  .title() / .upper() → seragamkan kasus",
    deepConcept: "Data teks dari pengguna hampir selalu kotor: spasi ganda, huruf acak, atau prefix tak seragam. Method string Python bersifat *immutable* (mengembalikan string baru), sehingga aman dirangkai (*chaining*).",
    deepBad: "nama = p['nama_pemasok']  # spasi & huruf acak bocor ke laporan",
    deepGood: "nama = p['nama_pemasok'].strip().title()",
    skillWeights: {
      corePython: 0.3,
      dataCleaning: 0.55,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.0,
      speedShortcuts: 0.1,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.str_cleaning", "py.strip_case", "py.dirty_text_defense"],
    estimatedMinutes: 5,
    tags: ["Tier 2", "String", "Cleaning"],
  },
  dasarNote: "Dasar: rantai `.strip().title()` dan `.strip().upper()` yang tahan `dirty_text`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: normalisasi kode barang dengan removeprefix dan join.",
      title: "Normalisasi Kode Barang & Tag Lokasi",
      subtitle: "Hapus awalan kode dengan removeprefix() dan gabungkan kembali memakai join().",
      brief:
        "Iterasi `gudang`. Ambil kode setelah prefix `\"GDG-\"` menggunakan `.strip().upper().removeprefix(\"GDG-\")` dan bentuk `kode_gabung` berupa string semua kode pendek dipisahkan `\" | \"` (terurut naik).",
      starterCode: `kode_gabung = ""`,
      refCode: `kode_pendek = sorted(
    g["kode_gudang"].strip().upper().removeprefix("GDG-")
    for g in gudang
    if g["kode_gudang"] is not None
)
kode_gabung = " | ".join(kode_pendek)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "kode_gabung" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:removeprefix", "call:join"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "gudang",
      targetColumns: ["kode_gudang"],
      logicDisplay: '" | ".join(sorted(k.strip().upper().removeprefix("GDG-")))',
      construct: "removeprefix() + ' | '.join()",
      hint1: "Panggil `.strip().upper()` sebelum `.removeprefix('GDG-')`.",
      hint2: "Urutkan hasilnya dengan `sorted()` lalu gabungkan memakai `' | '.join(...)`.",
      hint3: "Struktur: kode = sorted(g['kode_gudang'].strip().upper().removeprefix('GDG-') ...); ' | '.join(kode)",
      pitfall: "Jangan pakai `.lstrip('GDG-')` karena itu menghapus karakter per huruf, bukan prefix utuh!",
      usecase: "Membersihkan kode cabang/SKU dari berbagai sistem gudang sebelum digabung.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: membersihkan nomor telepon pemasok menjadi digit murni.",
      title: "Sanitasi Nomor Telepon Pemasok",
      subtitle: "Hapus tanda hubung dan spasi pada telepon menggunakan .replace().",
      brief:
        "Iterasi `pemasok`. Bersihkan `telepon`: jika `None` beri `\"KOSONG\"`, selain itu hapus `\"-\"` dan spasi memakai `.replace()`, lalu simpan ke list `telp_bersih` berisi `{nama, telp}` (nama di-strip dan uppercase).",
      starterCode: `telp_bersih = []`,
      refCode: `telp_bersih = []
for p in pemasok:
    t = p["telepon"]
    bersih = "KOSONG" if t is None else str(t).replace("-", "").replace(" ", "").strip()
    nm = "-" if p["nama_pemasok"] is None else p["nama_pemasok"].strip().upper()
    telp_bersih.append({"nama": nm, "telp": bersih})`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "telp_bersih" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:replace", "call:strip"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["dirty_text", "none_nan"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pemasok",
      targetColumns: ["nama_pemasok", "telepon"],
      logicDisplay: 't.replace("-", "").replace(" ", "").strip()',
      construct: "str.replace() + .strip()",
      hint1: "Tangani nilai `telepon is None` menjadi `'KOSONG'`.",
      hint2: "Rangkai `.replace('-', '').replace(' ', '').strip()` pada string telepon.",
      hint3: "Struktur: bersih = 'KOSONG' if t is None else str(t).replace('-', '').replace(' ', '').strip()",
      pitfall: "Tanpa cek `is None`, pemanggilan `.replace()` akan melempar `AttributeError`.",
      usecase: "Standardisasi nomor telepon sebelum deduplikasi kontak CRM.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: membuat slug URL bersih dari nama produk warung.",
      title: "Generator Slug Katalog Produk",
      subtitle: "Ubah nama produk menjadi slug lowercase bertanda hubung dengan split/join.",
      brief:
        "Untuk tiap produk di `produk_warung`, ubah `nama` menjadi slug URL: huruf kecil, spasi ganda/tepi dirapikan lewat `.lower().split()` lalu digabung dengan `\"-\"` (`\"-\".join(...)`). Simpan list terurut dict `{kode, slug}` ke `katalog_slug`.",
      datasetId: "warung-kas",
      starterCode: `katalog_slug = []`,
      refCode: `katalog_slug = sorted(
    [
        {"kode": p["kode"].strip().upper(), "slug": "-".join(p["nama"].lower().split())}
        for p in produk_warung
    ],
    key=lambda x: x["kode"],
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "katalog_slug" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:split", "call:join", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["kode", "nama"],
      logicDisplay: '"-".join(nama.lower().split())',
      construct: ".split() + '-'.join()",
      hint1: "`.split()` tanpa argumen otomatis membuang spasi tepi dan spasi ganda di tengah.",
      hint2: "Gabungkan hasil `.lower().split()` menggunakan `'-'.join(...)` lalu urutkan menurut `kode`.",
      hint3: "Struktur: slug = '-'.join(p['nama'].lower().split())",
      pitfall: "Memakai `.replace(' ', '-')` akan meninggalkan tanda `---` ganda jika input memiliki banyak spasi.",
      usecase: "Pembuatan URL produk SEO-friendly pada toko online.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) dengan pemisah '{{sep}}'.",
    title: "Normalisasi Pemasok (Dinamis #{{seedTag}})",
    brief:
      "Dataset gudang diacak ({{seedTag}}). Bersihkan `pemasok` menjadi list `kontak_bersih` berisi `{nama, kota}` (`nama` = `.strip().title()`, `kota` = `.strip().upper()` atau `'{{missing}}'`).",
    construct: "str.strip() / .title() / .upper()",
    targetDatasetVar: "pemasok",
    targetColumns: ["nama_pemasok", "kota"],
    pitfall: "Gunakan label fallback `'{{missing}}'` untuk nilai None.",
    usecase: "Sanitasi cepat data vendor lintas cabang.",
    hint1: "Tangani nilai `None` memakai `is not None`.",
    hint2: "Rangkai `.strip().title()` untuk nama dan `.strip().upper()` untuk kota.",
    hint3: "Struktur: kota = p['kota'].strip().upper() if p['kota'] is not None else '{{missing}}'",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m22:${seed}`));
      const missing = ["-", "TIDAK DIKETAHUI", "N/A"][Math.floor(rng() * 3)];
      return {
        params: { missing, sep: "-" },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `kontak_bersih = []`,
        refCode: `kontak_bersih = [
    {
        "nama": p["nama_pemasok"].strip().title() if p["nama_pemasok"] is not None else ${JSON.stringify(missing)},
        "kota": p["kota"].strip().upper() if p["kota"] is not None else ${JSON.stringify(missing)},
    }
    for p in pemasok
]`,
        logicDisplay: `fallback = '${missing}'`,
      };
    },
  },
};

export const t2m23Bundle: CompactMissionBundle = {
  def: {
    id: "t2-23-regex-ekstraksi-validasi",
    tier: 2,
    moduleCode: "2.3",
    datasetId: "gudang-stok",
    title: "Regex (re) untuk Ekstraksi & Validasi",
    subtitle: "Gunakan re.search, re.findall, re.sub, dan named group pada catatan operasional.",
    brief:
      "Gunakan modul `re` untuk mengekstrak angka diskon dari field `keterangan` di `mutasi_stok` yang memuat pola `Diskon <angka>` (misalnya `\"Diskon 10% pemasok\"` → `10`, `\"Diskon 10rb tunai\"` → `10`). Simpan list `diskon_ditemukan` berisi integer semua angka yang cocok (urut sesuai kemunculan).",
    starterCode: `import re\ndiskon_ditemukan = []`,
    refCode: `import re
diskon_ditemukan = []
for m in mutasi_stok:
    ket = m["keterangan"]
    if ket is not None:
        hit = re.search(r"diskon\\s+(?P<nilai>\\d+)", ket, flags=re.IGNORECASE)
        if hit:
            diskon_ditemukan.append(int(hit.group("nilai")))`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "diskon_ditemukan" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:re", "call:search"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["dirty_text", "none_nan"],
      targetAttempts: 3,
    },
    targetDatasetVar: "mutasi_stok",
    targetColumns: ["keterangan"],
    logicDisplay: 're.search(r"diskon\\s+(?P<nilai>\\d+)", ket, flags=re.IGNORECASE)',
    construct: "re.search + named group (?P<nilai>...)",
    hint1: "Gunakan raw string `r\"...\"` dan flag `re.IGNORECASE` agar tahan perubahan huruf besar/kecil.",
    hint2: "Gunakan named group `(?P<nilai>\\d+)` dan cek `if hit:` sebelum mengambil `.group('nilai')`.",
    hint3: "Struktur: hit = re.search(r'diskon\\s+(?P<nilai>\\d+)', ❬ket❭, flags=re.IGNORECASE); if hit: int(hit.group('nilai'))",
    pitfall: "Tanpa `re.IGNORECASE`, seed `dirty_text` (huruf kecil/besar acak) tidak akan cocok.",
    usecase: "Ekstraksi otomatis nominal promo, nomor PO, atau kode tracking dari catatan bebas.",
    deepEquation: 'r"diskon\\s+(?P<nilai>\\d+)"  →  hit.group("nilai")',
    deepConcept: "Modul `re` mengenali pola teks terstruktur di dalam kalimat bebas. Selalu awali pola dengan `r\"...\"` (*raw string*) agar backslash tidak dimakan parser string Python.",
    deepBad: 're.search("diskon \\d+", ket).group()  # crash jika None & tanpa raw string',
    deepGood: 'm = re.search(r"diskon\\s+(?P<nilai>\\d+)", ket, re.IGNORECASE)\nif m: val = int(m.group("nilai"))',
    skillWeights: {
      corePython: 0.3,
      dataCleaning: 0.55,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.05,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.regex_search", "py.regex_named_group", "py.regex_clean"],
    estimatedMinutes: 7,
    tags: ["Tier 2", "Regex", "re"],
  },
  dasarNote: "Dasar: `re.search` case-insensitive dengan named group dan null guard.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: re.findall untuk mengambil semua kode SKU dari teks.",
      title: "Validasi Format Kode Barang (re.fullmatch)",
      subtitle: "Validasi seluruh kode SKU retail cocok pola 3 huruf - 3 digit.",
      brief:
        "Gunakan `re.fullmatch(r\"[A-Z]{3}-\\d{3}\", ...)` untuk memeriksa `sku` pada `sku_retail` (setelah `.strip().upper()`). Simpan list terurut `sku_valid`.",
      datasetId: "toko-retail",
      starterCode: `import re\nsku_valid = []`,
      refCode: `import re
sku_valid = sorted(
    s["sku"].strip().upper()
    for s in sku_retail
    if s["sku"] is not None and re.fullmatch(r"[A-Z]{3}-\\d{3}", s["sku"].strip().upper())
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "sku_valid" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:re", "call:fullmatch"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku"],
      logicDisplay: 're.fullmatch(r"[A-Z]{3}-\\d{3}", sku)',
      construct: "re.fullmatch() validasi",
      hint1: "Normalisasi dengan `.strip().upper()` sebelum validasi regex.",
      hint2: "Gunakan `re.fullmatch()` agar string dengan akhiran ekstra tidak ikut lolos.",
      hint3: "Struktur: re.fullmatch(r'[A-Z]{3}-\\d{3}', ❬sku_bersih❭)",
      pitfall: "`re.match()` hanya mengecek awal string sehingga `'ELK-101XYZ'` tetap dianggap cocok!",
      usecase: "Validasi kode SKU, nomor KTP, atau format NPWP saat impor CSV.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: re.sub untuk membersihkan non-digit dari nomor telepon.",
      title: "Hapus Karakter Non-Digit dengan re.sub()",
      subtitle: "Ubah nomor telepon dengan simbol apa pun menjadi angka murni.",
      brief:
        "Iterasi `pemasok`. Gunakan `re.sub(r\"\\D+\", \"\", ...)` pada `telepon` yang tidak `None` untuk membentuk list dict `hasil_telp` berisi `{nama, digit}` (jika `None`, `digit` = `\"\"`).",
      starterCode: `import re\nhasil_telp = []`,
      refCode: `import re
hasil_telp = [
    {
        "nama": p["nama_pemasok"].strip() if p["nama_pemasok"] is not None else "",
        "digit": "" if p["telepon"] is None else re.sub(r"\\D+", "", str(p["telepon"])),
    }
    for p in pemasok
]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_telp" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:re", "call:sub"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["dirty_text", "none_nan"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pemasok",
      targetColumns: ["nama_pemasok", "telepon"],
      logicDisplay: 're.sub(r"\\D+", "", telp)',
      construct: "re.sub() sanitasi",
      hint1: "Pola `\\D+` mencocokkan semua karakter selain digit angka.",
      hint2: "Ganti `\\D+` dengan string kosong `\"\"` memakai `re.sub()`.",
      hint3: "Struktur: digit = '' if t is None else re.sub(r'\\D+', '', str(t))",
      pitfall: "Jangan lupa `is None` guard agar telepon kosong tidak crash.",
      usecase: "Menyeragamkan format telepon `+62 812-3456-7890` atau `(021) 555-1234`.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: re.findall untuk mengekstrak tahun & nomor urut dari faktur.",
      title: "Ekstrak Pola Faktur dengan re.findall()",
      subtitle: "Ambil seluruh grup angka dari nomor faktur retail ke struktur tuple.",
      brief:
        "Iterasi `faktur_retail` (urut `no_faktur`). Pakai `re.findall(r\"\\d+\", f[\"no_faktur\"])` untuk mengekstrak `[tahun, urut]` dan simpan ke list `meta_faktur` berupa dict `{\"no_faktur\": ..., \"tahun\": int(...), \"urut\": int(...)}`.",
      datasetId: "toko-retail",
      starterCode: `import re\nmeta_faktur = []`,
      refCode: `import re
meta_faktur = []
for f in sorted(faktur_retail, key=lambda x: x["no_faktur"]):
    angka = re.findall(r"\\d+", f["no_faktur"])
    meta_faktur.append({
        "no_faktur": f["no_faktur"],
        "tahun": int(angka[0]),
        "urut": int(angka[1]),
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "meta_faktur" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:re", "call:findall", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["no_faktur"],
      logicDisplay: 're.findall(r"\\d+", "INV-2026-01") -> ["2026", "01"]',
      construct: "re.findall() + sorted()",
      hint1: "Urutkan `faktur_retail` berdasarkan `no_faktur` terlebih dahulu.",
      hint2: "Ambil semua segmen angka dengan `re.findall(r'\\d+', ...)` lalu konversi ke `int`.",
      hint3: "Struktur: angka = re.findall(r'\\d+', f['no_faktur']); tahun = int(angka[0]); urut = int(angka[1])",
      pitfall: "Tanpa `sorted()`, output gagal pada seed `shuffle_order`.",
      usecase: "Memecah kode dokumen akuntansi untuk penomoran ulang tahun fiskal.",
    },
  ],
  dynamic: {
    note: "Skenario regex dinamis ({{seedTag}}) mencari kata kunci '{{keyword}}'.",
    title: "Ekstraksi Regex '{{keyword}}' (Dinamis #{{seedTag}})",
    brief:
      "Dataset gudang diacak ({{seedTag}}). Cari angka setelah kata `{{keyword}}` (case-insensitive) pada `keterangan` di `mutasi_stok` dan simpan ke list `diskon_ditemukan`.",
    construct: "re.search() + IGNORECASE",
    targetDatasetVar: "mutasi_stok",
    targetColumns: ["keterangan"],
    pitfall: "Pastikan regex tetap case-insensitive (`re.IGNORECASE`).",
    usecase: "Ekstraksi pola log bebas dinamis.",
    hint1: "Gunakan `re.search(r'{{keyword}}\\s+(\\d+)', ket, re.IGNORECASE)`.",
    hint2: "Abaikan `keterangan is None`.",
    hint3: "Struktur: hit = re.search(r'{{keyword}}\\s+(?P<nilai>\\d+)', ket, re.IGNORECASE)",
    buildVariant: (seed, baseDataset) => {
      const ds = buildMutatedListDataset(baseDataset, seed);
      return {
        params: { keyword: "diskon" },
        datasetOverride: ds,
        starterCode: `import re\ndiskon_ditemukan = []`,
        refCode: `import re
diskon_ditemukan = []
for m in mutasi_stok:
    ket = m["keterangan"]
    if ket is not None:
        hit = re.search(r"diskon\\s+(?P<nilai>\\d+)", ket, flags=re.IGNORECASE)
        if hit:
            diskon_ditemukan.append(int(hit.group("nilai")))`,
        logicDisplay: 're.search(r"diskon\\s+(?P<nilai>\\d+)", ket, re.IGNORECASE)',
      };
    },
  },
};

export const t2m24Bundle: CompactMissionBundle = {
  def: {
    id: "t2-24-datetime-bisnis",
    tier: 2,
    moduleCode: "2.4",
    datasetId: "kpr-finance",
    title: "Tanggal & Waktu Bisnis (datetime)",
    subtitle: "Hitung selisih hari jatuh tempo & keterlambatan invoice memakai datetime.strptime dan timedelta.",
    brief:
      "Gunakan `datetime.strptime(s, \"%Y-%m-%d\").date()`. Dengan tanggal acuan `acuan = date(2026, 11, 15)`, iterasi `invoice_piutang` dan hitung `selisih_hari` (`(tgl_bayar atau acuan) - jatuh_tempo`). Simpan list terurut menurut `no_invoice` berisi dict `{\"no_invoice\", \"terlambat_hari\": max(0, selisih), \"lunas\": tanggal_bayar is not None}` ke `aging_invoice`.",
    starterCode: `from datetime import date, datetime\nacuan = date(2026, 11, 15)\naging_invoice = []`,
    refCode: `from datetime import date, datetime
acuan = date(2026, 11, 15)
aging_invoice = []
for inv in sorted(invoice_piutang, key=lambda x: x["no_invoice"]):
    jatuh = datetime.strptime(inv["jatuh_tempo"], "%Y-%m-%d").date()
    selesai = acuan if inv["tanggal_bayar"] is None else datetime.strptime(inv["tanggal_bayar"], "%Y-%m-%d").date()
    selisih = (selesai - jatuh).days
    aging_invoice.append({
        "no_invoice": inv["no_invoice"],
        "terlambat_hari": max(0, selisih),
        "lunas": inv["tanggal_bayar"] is not None,
    })`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "aging_invoice" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:datetime", "call:strptime"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "invoice_piutang",
    targetColumns: ["no_invoice", "jatuh_tempo", "tanggal_bayar"],
    logicDisplay: "(selesai - jatuh_tempo).days  |  terlambat = max(0, selisih)",
    construct: "datetime.strptime + date diff .days",
    hint1: "Jangan mengurangi string tanggal secara langsung; parse dulu dengan `datetime.strptime(..., '%Y-%m-%d').date()`.",
    hint2: "Gunakan `acuan` ketika `tanggal_bayar is None`, lalu ambil `.days` dari selisih dua `date`.",
    hint3: "Struktur: selesai = acuan if ❬tgl is None❭ else datetime.strptime(...).date(); max(0, (selesai - jatuh).days)",
    pitfall: "Tertukar format `%m` (bulan) vs `%M` (menit) adalah bug klasik `strptime`!",
    usecase: "Laporan aging piutang dan denda keterlambatan pembayaran invoice.",
    deepEquation: "overdue = max(0, (tgl_bayar_atau_acuan − jatuh_tempo).days)",
    deepConcept: "Modul `datetime` menangani panjang bulan (28/29/30/31) dan tahun kabisat secara otomatis. Selisih dua objek `date` menghasilkan `timedelta` yang menyediakan atribut `.days`.",
    deepBad: 'int(inv["jatuh_tempo"][-2:]) - 15  # rusak saat lintas bulan!',
    deepGood: '(datetime.strptime(s, "%Y-%m-%d").date() - jatuh).days',
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.25,
      pandasAnalytics: 0.15,
      architecturePerformance: 0.05,
      speedShortcuts: 0.05,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.datetime_strptime", "py.timedelta_days", "py.invoice_aging"],
    estimatedMinutes: 6,
    tags: ["Tier 2", "datetime", "Finance"],
  },
  dasarNote: "Dasar: selisih tanggal jatuh tempo dengan `strptime` dan `.days`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menambah timedelta untuk menghitung tanggal jatuh tempo baru.",
      title: "Proyeksi Tanggal Jatuh Tempo (+N Hari)",
      subtitle: "Gunakan timedelta(days=30) dan strftime untuk memformat tanggal Indonesia.",
      brief:
        "Untuk setiap invoice di `invoice_piutang` (urut `no_invoice`), hitung tanggal perpanjangan `jatuh_tempo + timedelta(days=30)` dan format sebagai `\"DD/MM/YYYY\"` (`strftime(\"%d/%m/%Y\")`). Simpan ke `jadwal_baru` berisi `{no_invoice, jatuh_tempo_baru}`.",
      starterCode: `from datetime import datetime, timedelta\njadwal_baru = []`,
      refCode: `from datetime import datetime, timedelta
jadwal_baru = []
for inv in sorted(invoice_piutang, key=lambda x: x["no_invoice"]):
    jatuh = datetime.strptime(inv["jatuh_tempo"], "%Y-%m-%d").date()
    baru = jatuh + timedelta(days=30)
    jadwal_baru.append({
        "no_invoice": inv["no_invoice"],
        "jatuh_tempo_baru": baru.strftime("%d/%m/%Y"),
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "jadwal_baru" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:datetime", "call:timedelta", "call:strftime"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "invoice_piutang",
      targetColumns: ["no_invoice", "jatuh_tempo"],
      logicDisplay: '(jatuh + timedelta(days=30)).strftime("%d/%m/%Y")',
      construct: "timedelta + strftime('%d/%m/%Y')",
      hint1: "Parse `jatuh_tempo` ke `date` terlebih dahulu.",
      hint2: "Tambahkan `timedelta(days=30)` lalu format dengan `.strftime('%d/%m/%Y')`.",
      hint3: "Struktur: baru = jatuh + timedelta(days=30); baru.strftime('%d/%m/%Y')",
      pitfall: "Format `%d/%m/%Y` memakai huruf kecil `m` untuk bulan, bukan `M`.",
      usecase: "Penjadwalan otomatis perpanjangan tempo pembayaran NET-30.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: menghitung masa kerja karyawan dalam hari penuh.",
      title: "Masa Kerja Karyawan (Per 1 Nov 2026)",
      subtitle: "Hitung durasi kerja karyawan dan label apakah sudah ≥ 2 tahun (730 hari).",
      brief:
        "Dengan `acuan = date(2026, 11, 1)`, iterasi `karyawan` (urut `nik`). Hitung `hari_kerja = (acuan - tanggal_masuk).days` dan `senior = hari_kerja >= 730`. Simpan ke `masa_kerja` berisi `{nik, hari_kerja, senior}`.",
      datasetId: "hr-payroll",
      starterCode: `from datetime import date, datetime\nacuan = date(2026, 11, 1)\nmasa_kerja = []`,
      refCode: `from datetime import date, datetime
acuan = date(2026, 11, 1)
masa_kerja = []
for k in sorted(karyawan, key=lambda x: x["nik"]):
    masuk = datetime.strptime(k["tanggal_masuk"], "%Y-%m-%d").date()
    hari_kerja = (acuan - masuk).days
    masa_kerja.append({
        "nik": k["nik"],
        "hari_kerja": hari_kerja,
        "senior": hari_kerja >= 730,
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "masa_kerja" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:datetime", "call:strptime", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "karyawan",
      targetColumns: ["nik", "tanggal_masuk"],
      logicDisplay: "hari_kerja = (acuan - masuk).days  |  senior = hari_kerja >= 730",
      construct: "datetime diff + threshold bool",
      hint1: "Parse `tanggal_masuk` dengan `datetime.strptime(..., '%Y-%m-%d').date()`.",
      hint2: "Kurangkan dari `acuan` lalu cek `hari_kerja >= 730`.",
      hint3: "Struktur: masuk = datetime.strptime(k['tanggal_masuk'], '%Y-%m-%d').date(); (acuan - masuk).days",
      pitfall: "Urutkan berdasarkan `nik` agar tahan terhadap seed `shuffle_order`.",
      usecase: "Penentuan kelayakan bonus tahunan dan cuti panjang karyawan.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: menghitung lama settlement marketplace ke rekening bank.",
      title: "Durasi Settlement Marketplace → Bank",
      subtitle: "Cocokkan tanggal order dengan tanggal cair mutasi bank dan hitung rata-rata hari cair.",
      brief:
        "Buat lookup `cair_map` (`kode_referensi -> tanggal_cair`) dari `mutasi_bank`. Untuk tiap order di `order_marketplace` yang ada di `cair_map` (urut `kode_order`), hitung `hari_cair = (tgl_cair - tgl_order).days`. Simpan ke dict `settlement_kpi` berisi `detail` (`[{kode_order, hari_cair}]`) dan `rata_hari` (`round(..., 2)`).",
      datasetId: "marketplace-bank",
      starterCode: `from datetime import datetime\nsettlement_kpi = {}`,
      refCode: `from datetime import datetime
cair_map = {m["kode_referensi"]: m["tanggal_cair"] for m in mutasi_bank}
detail = []
for o in sorted(order_marketplace, key=lambda x: x["kode_order"]):
    tgl_cair_str = cair_map.get(o["kode_order"])
    if tgl_cair_str is not None:
        t_ord = datetime.strptime(o["tanggal_order"], "%Y-%m-%d").date()
        t_cair = datetime.strptime(tgl_cair_str, "%Y-%m-%d").date()
        detail.append({
            "kode_order": o["kode_order"],
            "hari_cair": (t_cair - t_ord).days,
        })
rata_hari = round(sum(d["hari_cair"] for d in detail) / len(detail), 2)
settlement_kpi = {"detail": detail, "rata_hari": rata_hari}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "settlement_kpi" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:datetime", "call:strptime", "call:get"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "order_marketplace",
      targetColumns: ["kode_order", "tanggal_order"],
      logicDisplay: "cair_map = {...}  |  hari = (t_cair - t_order).days",
      construct: "hash lookup + strptime diff",
      hint1: "Buat peta `kode_referensi -> tanggal_cair` agar pencocokan O(1).",
      hint2: "Hitung selisih `.days` hanya untuk order yang sudah cair (`is not None`).",
      hint3: "Struktur: t_cair = datetime.strptime(tgl, '%Y-%m-%d').date(); (t_cair - t_ord).days",
      pitfall: "Tanpa `is not None`, order yang belum cair akan memicu `TypeError`.",
      usecase: "Memantau SLA pencairan dana antar platform marketplace.",
    },
  ],
  dynamic: {
    note: "Skenario aging dinamis ({{seedTag}}) dengan tanggal acuan 2026-11-{{day}}.",
    title: "Aging Piutang Per 2026-11-{{day}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset keuangan diacak ({{seedTag}}). Hitung `aging_invoice` dengan `acuan = date(2026, 11, {{day}})`.",
    construct: "datetime.strptime + date diff",
    targetDatasetVar: "invoice_piutang",
    targetColumns: ["no_invoice", "jatuh_tempo", "tanggal_bayar"],
    pitfall: "Gunakan tanggal acuan `date(2026, 11, {{day}})`.",
    usecase: "Rekap aging harian sesuai tanggal cut-off laporan.",
    hint1: "Tetapkan `acuan = date(2026, 11, {{day}})`.",
    hint2: "Parse `jatuh_tempo` dan `tanggal_bayar` memakai `%Y-%m-%d`.",
    hint3: "Struktur: selisih = (selesai - jatuh).days; max(0, selisih)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m24:${seed}`));
      const day = 10 + Math.floor(rng() * 18);
      return {
        params: { day },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from datetime import date, datetime\nacuan = date(2026, 11, ${day})\naging_invoice = []`,
        refCode: `from datetime import date, datetime
acuan = date(2026, 11, ${day})
aging_invoice = []
for inv in sorted(invoice_piutang, key=lambda x: x["no_invoice"]):
    jatuh = datetime.strptime(inv["jatuh_tempo"], "%Y-%m-%d").date()
    selesai = acuan if inv["tanggal_bayar"] is None else datetime.strptime(inv["tanggal_bayar"], "%Y-%m-%d").date()
    selisih = (selesai - jatuh).days
    aging_invoice.append({
        "no_invoice": inv["no_invoice"],
        "terlambat_hari": max(0, selisih),
        "lunas": inv["tanggal_bayar"] is not None,
    })`,
        logicDisplay: `acuan = date(2026, 11, ${day})`,
      };
    },
  },
};

export const t2m25Bundle: CompactMissionBundle = {
  def: {
    id: "t2-25-try-except-spesifik",
    tier: 2,
    moduleCode: "2.5",
    datasetId: "warung-kas",
    title: "Validasi & try / except Spesifik",
    subtitle: "Tangkap ZeroDivisionError / ValueError secara sempit dan hindari bare except:.",
    brief:
      "Tulis fungsi `bagi_aman(a, b)` yang mengembalikan `a / b`, namun bila terjadi `ZeroDivisionError` atau `TypeError` mengembalikan `None`. Dilarang memakai `except:` kosong (*bare except*).",
    starterCode: `def bagi_aman(a, b):\n    return None`,
    refCode: `def bagi_aman(a, b):
    try:
        return a / b
    except (ZeroDivisionError, TypeError):
        return None`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "bagi_aman",
        testCalls: [
          [10, 2],
          [10, 0],
          [9, 3],
          ["10", 2],
        ],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
      forbiddenConstructs: ["hasBareExcept"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    logicDisplay: "try: return a / b  except (ZeroDivisionError, TypeError): return None",
    construct: "try / except spesifik",
    hint1: "Jangan menulis `except:` tanpa nama tipe exception.",
    hint2: "Sebutkan `(ZeroDivisionError, TypeError)` pada blok `except`.",
    hint3: "Struktur: try: return a / b; except (ZeroDivisionError, TypeError): return None",
    pitfall: "Bare `except:` menelan bug logika tak terduga dan langsung gagal gerbang D4.",
    usecase: "Perhitungan rasio keuangan aman terhadap pembagi nol atau input korup.",
    deepEquation: "except (ZeroDivisionError, TypeError):   vs   except:  (berbahaya!)",
    deepConcept: "Penanganan error yang profesional selalu spesifik. Bare `except:` menyembunyikan `NameError`, `KeyboardInterrupt`, hingga typo kode sehingga debugging menjadi mimpi buruk.",
    deepBad: "try: return a / b\nexcept: return None  # menelan semua error termasuk typo!",
    deepGood: "try: return a / b\nexcept (ZeroDivisionError, TypeError): return None",
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.15,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.35,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.try_except_specific", "py.anti_bare_except", "py.defensive_io"],
    estimatedMinutes: 5,
    tags: ["Tier 2", "Exception", "PEP-8"],
  },
  dasarNote: "Dasar: menangkap tuple exception spesifik tanpa bare `except:`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: parsing angka string dengan ValueError.",
      title: "Parser Angka Aman (ValueError)",
      subtitle: "Konversi string kotor menjadi integer atau fallback default tanpa crash.",
      brief:
        "Tulis fungsi `parse_int_aman(teks, default=0)` yang membersihkan spasi serta tanda koma, lalu mencoba `int(...)`. Tangkap `(ValueError, TypeError)` dan kembalikan `default`.",
      starterCode: `def parse_int_aman(teks, default=0):\n    return default`,
      refCode: `def parse_int_aman(teks, default=0):
    try:
        bersih = str(teks).replace(",", "").strip()
        if teks is None:
            return default
        return int(bersih)
    except (ValueError, TypeError):
        return default`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "parse_int_aman",
          testCalls: [
            ["15,000"],
            ["  42  "],
            ["bukan angka", -1],
            [null as unknown as string, 99],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept", "hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "except (ValueError, TypeError): return default",
      construct: "try / except ValueError",
      hint1: "Tangani `teks is None` lebih dulu sebelum memanggil `str(teks)`.",
      hint2: "Tangkap `(ValueError, TypeError)` secara eksplisit.",
      hint3: "Struktur: try: return int(str(teks).replace(',', '').strip()) except (ValueError, TypeError): return default",
      pitfall: "Jangan lupa `str(None)` adalah `'None'`, bukan error — jadi cek `is None` dulu!",
      usecase: "Parsing kolom harga berformat koma dari file CSV eksternal.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: menangkap KeyError saat lookup bersarang.",
      title: "Lookup Aman KeyError pada Payload JSON",
      subtitle: "Ambil payload['total'] dari event aplikasi secara aman dengan try/except KeyError.",
      brief:
        "Iterasi `event_aplikasi`. Gunakan `try / except KeyError` untuk mengambil `ev[\"payload\"][\"total\"]` (fallback `0` bila kunci tidak ada). Simpan ke list `total_per_event` berisi integer.",
      datasetId: "json-events",
      starterCode: `total_per_event = []`,
      refCode: `total_per_event = []
for ev in event_aplikasi:
    try:
        total_per_event.append(ev["payload"]["total"])
    except KeyError:
        total_per_event.append(0)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "total_per_event" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept"],
        hiddenSeeds: ["extra_rows"],
        targetAttempts: 3,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["payload"],
      logicDisplay: "try: ev['payload']['total']  except KeyError: 0",
      construct: "try / except KeyError",
      hint1: "Event `signup` tidak memiliki kunci `total` di dalam `payload`.",
      hint2: "Tangkap `KeyError` secara spesifik dan tambahkan `0` sebagai fallback.",
      hint3: "Struktur: try: acc.append(ev['payload']['total']) except KeyError: acc.append(0)",
      pitfall: "Bare `except:` akan dianggap gagal di gerbang D4.",
      usecase: "Ekstraksi aman log webhook yang skemanya berbeda antar event.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: fungsi hitung margin persen tahan pembagi nol.",
      title: "Rasio Margin Aman dengan try/except/else",
      subtitle: "Gunakan blok lengkap try/except ZeroDivisionError/else pada fungsi rasio.",
      brief:
        "Tulis `margin_persen_aman(harga, modal)` yang mengembalikan `round((harga - modal) / harga * 100, 2)` ketika `harga != 0`, atau `0.0` jika memicu `ZeroDivisionError` atau `TypeError`.",
      starterCode: `def margin_persen_aman(harga, modal):\n    return 0.0`,
      refCode: `def margin_persen_aman(harga, modal):
    try:
        rasio = (harga - modal) / harga
    except (ZeroDivisionError, TypeError):
        return 0.0
    else:
        return round(rasio * 100, 2)`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "margin_persen_aman",
          testCalls: [
            [10000, 4000],
            [0, 5000],
            [25000, 10000],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef", "hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga", "modal"],
      logicDisplay: "try: rasio = ...  except (ZeroDivisionError, TypeError): return 0.0  else: return round(...)",
      construct: "try / except / else",
      hint1: "Jaga operasi pembagian di dalam blok `try`.",
      hint2: "Letakkan `round(rasio * 100, 2)` di blok `else` agar hanya baris pembagian yang diawasi.",
      hint3: "Struktur: try: rasio = (h - m) / h  except (ZeroDivisionError, TypeError): return 0.0  else: return round(rasio * 100, 2)",
      pitfall: "Jangan menangkap `Exception` umum atau bare `except:`.",
      usecase: "KPI margin produk otomatis yang aman terhadap SKU bonus berharga Rp 0.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) dengan nilai fallback {{fallback}}.",
    title: "Bagi Aman fallback={{fallback}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tulis `bagi_aman(a, b)` yang menangkap `(ZeroDivisionError, TypeError)` dan mengembalikan `{{fallback}}`.",
    construct: "try / except spesifik",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Gunakan fallback `{{fallback}}` dan hindari bare `except:`.",
    usecase: "Wrapper aritmetika aman pada API analitik.",
    hint1: "Gunakan tuple `(ZeroDivisionError, TypeError)`.",
    hint2: "Kembalikan `{{fallback}}` di blok `except`.",
    hint3: "Struktur: try: return a / b except (ZeroDivisionError, TypeError): return {{fallback}}",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m25:${seed}`));
      const fallback = [0, -1][Math.floor(rng() * 2)];
      return {
        params: { fallback },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def bagi_aman(a, b):\n    return ${fallback}`,
        refCode: `def bagi_aman(a, b):
    try:
        return a / b
    except (ZeroDivisionError, TypeError):
        return ${fallback}`,
        logicDisplay: `except (ZeroDivisionError, TypeError): return ${fallback}`,
      };
    },
  },
};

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
