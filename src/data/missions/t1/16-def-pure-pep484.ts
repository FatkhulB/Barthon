import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t1m16Bundle: CompactMissionBundle = {
  def: {
    id: "t1-16-def-pure-pep484",
    tier: 1,
    moduleCode: "1.6",
    datasetId: "warung-kas",
    title: "Modular def, Pure Function & PEP-484",
    subtitle: "Tulis fungsi murni tanpa mutable default argument (def f(x=[])).",
    brief:
      "Tulis fungsi `hitung_keranjang(items, diskon_list=None)` yang mengembalikan total bayar (`max(0, subtotal - total_diskon)`). Jika `diskon_list is None`, perlakukan sebagai daftar kosong tanpa memakai default mutable `[]` dan tanpa memutasi argumen pemanggil.",
    starterCode: `def hitung_keranjang(items, diskon_list=None):\n    # tulis logika di sini\n    return 0`,
    refCode: `def hitung_keranjang(items, diskon_list=None):
    """Hitung total bayar keranjang secara murni tanpa mutable default."""
    subtotal = sum(item["qty"] * item["harga"] for item in items)
    daftar_diskon = [] if diskon_list is None else diskon_list
    return max(0, subtotal - sum(daftar_diskon))`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "hitung_keranjang",
        testCalls: [
          [[{ qty: 2, harga: 10000 }, { qty: 1, harga: 15000 }]],
          [[{ qty: 3, harga: 8000 }], [5000, 1000]],
          [[{ qty: 1, harga: 5000 }], [10000]],
          [[]],
        ],
      },
      expectedOrderMatters: true,
      mustPreserveInputs: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: ["hasMutableDefault", "hasEqNone"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    logicDisplay: "def hitung_keranjang(items, diskon_list=None): return max(0, subtotal - potongan)",
    construct: "def pure function + diskon_list=None",
    hint1: "Jangan menulis `diskon_list=[]` di signature fungsi — itu adalah jebakan mutable default Python.",
    hint2: "Gunakan `diskon_list=None` lalu cek `if diskon_list is None:` di dalam tubuh fungsi.",
    hint3: "Struktur: def hitung_keranjang(items, diskon_list=None): daftar = [] if ❬cek None❭ else diskon_list; return max(0, ...)",
    pitfall: "Nilai default `[]` dibuat SEKALI saat fungsi didefinisikan dan dibagi lintas pemanggilan!",
    usecase: "Fungsi kalkulasi checkout yang aman dipanggil berkali-kali di backend dan unit test.",
    deepEquation: "def f(x=None): x = [] if x is None else x   (bukan def f(x=[]):)",
    deepConcept: "Di CPython, ekspresi default parameter dievaluasi sekali saat `def` dijalankan. Jika default berupa `[]` atau `{}`, mutasi dari satu panggilan akan bocor ke panggilan berikutnya. Pola wajib: gunakan `None` sebagai sentinel.",
    deepBad: "def tambah(item, acc=[]): acc.append(item); return acc  # bocor lintas call!",
    deepGood: "def tambah(item, acc=None): res = [] if acc is None else list(acc); res.append(item); return res",
    styleHints: {
      hitung_keranjang: {
        params: {
          items: "list[dict[str, int]]",
          diskon_list: "list[int] | None",
        },
        returns: "int",
      },
    },
    skillWeights: {
      corePython: 0.5,
      dataCleaning: 0.05,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.35,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.def_pure", "py.mutable_default", "py.pep484_hints"],
    estimatedMinutes: 7,
    tags: ["Tier 1", "Fungsi", "PEP-484"],
  },
  dasarNote: "Dasar: fungsi murni dengan sentinel `None` sebagai pengganti default mutable.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: fungsi normalisasi teks aman dengan parameter opsional.",
      title: "Fungsi Format Label Harga Rupiah",
      subtitle: "Buat fungsi murni pemformat label katalog dengan prefix opsional.",
      brief:
        "Tulis `format_label(nama, harga, prefix=\"Rp\")` yang mengembalikan string `\"<NAMA> - <prefix> <harga dengan koma>\"` (nama di-strip dan uppercase).",
      starterCode: `def format_label(nama, harga, prefix="Rp"):\n    return ""`,
      refCode: `def format_label(nama, harga, prefix="Rp"):
    nama_bersih = nama.strip().upper()
    return f"{nama_bersih} - {prefix} {harga:,.0f}"`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "format_label",
          testCalls: [
            ["  kopi tubruk ", 8000],
            ["matcha latte", 25000, "IDR"],
            ["Es Teh", 10000],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasMutableDefault"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama", "harga"],
      logicDisplay: 'f"{nama.strip().upper()} - {prefix} {harga:,.0f}"',
      construct: "def + default str param + f-string",
      hint1: "Bersihkan `nama` dengan `.strip().upper()` sebelum diformat.",
      hint2: "Gunakan parameter default `prefix='Rp'` dan format `harga:,.0f` di dalam f-string.",
      hint3: "Struktur: def format_label(nama, harga, prefix='Rp'): return f\"{❬nama bersih❭} - {prefix} {harga:,.0f}\"",
      pitfall: "Default immutable seperti `'Rp'` aman, berbeda dengan `[]` atau `{}`.",
      usecase: "Helper tampilan harga seragam lintas halaman aplikasi POS.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: fungsi pure agregasi tanpa memutasi list input.",
      title: "Fungsi Ringkas Margin Aman (Pure)",
      subtitle: "Hitung daftar margin positif tanpa mengubah list transaksi masuk.",
      brief:
        "Tulis `tambah_tag_aman(tags, tag_baru)` yang mengembalikan list BARU berisi seluruh elemen `tags` ditambah `tag_baru` (jika belum ada), tanpa memutasi list `tags` pemanggil.",
      starterCode: `def tambah_tag_aman(tags, tag_baru):\n    return []`,
      refCode: `def tambah_tag_aman(tags, tag_baru):
    hasil = list(tags)
    if tag_baru not in hasil:
        hasil.append(tag_baru)
    return hasil`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "tambah_tag_aman",
          testCalls: [
            [["promo", "qris"], "vip"],
            [["promo", "qris"], "promo"],
            [[], "baru"],
          ],
        },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasMutableDefault"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama"],
      logicDisplay: "hasil = list(tags)  # salin dulu sebelum .append()",
      construct: "pure copy + membership check",
      hint1: "Salin `tags` ke list baru dengan `list(tags)` sebelum memanggil `.append()`.",
      hint2: "Periksa `if tag_baru not in hasil:` sebelum menambahkan.",
      hint3: "Struktur: hasil = list(tags); if ❬belum ada❭: hasil.append(tag_baru); return hasil",
      pitfall: "Memanggil `tags.append(tag_baru)` langsung akan memutasi input dan gagal gerbang D3.",
      usecase: "Update metadata produk pada pipeline fungsional tanpa efek samping.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: fungsi hitung pajak + diskon bersyarat dengan kwargs/default aman.",
      title: "Kalkulator Total Bersih Modular",
      subtitle: "Rancang fungsi murni dengan parameter diskon dan tarif pajak opsional.",
      brief:
        "Tulis `hitung_total_bersih(harga, qty, diskon_pct=0, pajak_pct=11)` yang mengembalikan integer hasil pembulatan `round()` dari `qty * harga * (1 - diskon_pct/100) * (1 + pajak_pct/100)`.",
      starterCode: `def hitung_total_bersih(harga, qty, diskon_pct=0, pajak_pct=11):\n    return 0`,
      refCode: `def hitung_total_bersih(harga, qty, diskon_pct=0, pajak_pct=11):
    bruto = harga * qty
    setelah_diskon = bruto * (1 - diskon_pct / 100)
    return round(setelah_diskon * (1 + pajak_pct / 100))`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "hitung_total_bersih",
          testCalls: [
            [10000, 2],
            [25000, 4, 10],
            [50000, 1, 20, 0],
            [15000, 3, 5, 11],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasMutableDefault"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "round(harga * qty * (1 - diskon/100) * (1 + pajak/100))",
      construct: "def multi-default params",
      hint1: "Hitung `bruto = harga * qty`, lalu kurangi diskon persen.",
      hint2: "Kalikan hasil setelah diskon dengan `(1 + pajak_pct / 100)` dan bungkus dengan `round()`.",
      hint3: "Struktur: bruto = harga * qty; net = bruto * (1 - diskon_pct / 100); return round(net * ...)",
      pitfall: "Menukar urutan pengurangan diskon dan penambahan pajak menghasilkan nilai identik di perkalian, namun jangan sampai menjumlahkan persen langsung.",
      usecase: "Modul kalkulasi harga akhir di keranjang belanja e-commerce.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) menguji batas minimal diskon {{minBiaya}}.",
    title: "Fungsi Keranjang + Biaya Layanan Rp {{minBiaya}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tulis `hitung_keranjang(items, diskon_list=None)` yang mengembalikan `max({{minBiaya}}, subtotal - sum(diskon))` secara murni tanpa mutable default.",
    construct: "def + diskon_list=None",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Gunakan batas bawah {{minBiaya}} dan sentinel `None`.",
    usecase: "Aturan minimum order dinamis pada platform pesan-antar.",
    hint1: "Hindari `diskon_list=[]` di signature fungsi.",
    hint2: "Kembalikan `max({{minBiaya}}, subtotal - sum(daftar_diskon))`.",
    hint3: "Struktur: daftar = [] if diskon_list is None else diskon_list; return max({{minBiaya}}, ...)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m16:${seed}`));
      const minBiaya = [0, 1000, 2000][Math.floor(rng() * 3)];
      return {
        params: { minBiaya },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def hitung_keranjang(items, diskon_list=None):\n    return 0`,
        refCode: `def hitung_keranjang(items, diskon_list=None):
    subtotal = sum(item["qty"] * item["harga"] for item in items)
    daftar_diskon = [] if diskon_list is None else diskon_list
    return max(${minBiaya}, subtotal - sum(daftar_diskon))`,
        logicDisplay: `max(${minBiaya}, subtotal - sum(diskon))`,
      };
    },
  },
};
