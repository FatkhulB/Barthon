import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t4m42Bundle: CompactMissionBundle = {
  def: {
    id: "t4-42-functional-sorted-functools",
    tier: 4,
    moduleCode: "4.2",
    datasetId: "kafe-pos",
    title: "Functional Python (sorted, partial, reduce, lru_cache)",
    subtitle: "Gunakan functools.partial dan reduce untuk menyusun pipeline fungsi yang bersih.",
    brief:
      "Gunakan `functools.partial` untuk membuat fungsi `hitung_harga_ppn` dari `tambah_pajak(nilai, tarif=0.11)` dengan `tarif=0.11`, lalu gunakan `functools.reduce` untuk menjumlahkan harga setelah pajak seluruh `pesanan_kafe` berstatus `\"Lunas\"`. Bulatkan hasil akhir ke integer (`round`) dan simpan ke `total_dengan_ppn`.",
    starterCode: `from functools import partial, reduce\ndef tambah_pajak(nilai, tarif=0.11):\n    return nilai * (1 + tarif)\ntotal_dengan_ppn = 0`,
    refCode: `from functools import partial, reduce

def tambah_pajak(nilai, tarif=0.11):
    return nilai * (1 + tarif)

hitung_harga_ppn = partial(tambah_pajak, tarif=0.11)
nilai_lunas = [
    hitung_harga_ppn(o["qty"] * (o["harga_satuan"] - o["diskon_unit"]))
    for o in pesanan_kafe
    if o["status"] == "Lunas"
]
total_dengan_ppn = round(reduce(lambda a, b: a + b, nilai_lunas, 0.0))`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "total_dengan_ppn" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:functools", "call:partial", "call:reduce"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["qty", "harga_satuan", "diskon_unit", "status"],
    logicDisplay: "partial(tambah_pajak, tarif=0.11)  +  reduce(add, nilai_lunas, 0.0)",
    construct: "functools.partial + reduce",
    hint1: "Buat fungsi terspesialisasi memakai `partial(tambah_pajak, tarif=0.11)`.",
    hint2: "Gunakan `reduce(lambda a, b: a + b, nilai_lunas, 0.0)` dengan nilai awal `0.0` agar aman saat list kosong.",
    hint3: "Struktur: f = partial(tambah_pajak, tarif=0.11); round(reduce(lambda a, b: a + b, ❬list❭, 0.0))",
    pitfall: "Memanggil `reduce` tanpa initializer `0.0` akan memicu `TypeError` bila input kosong.",
    usecase: "Menyusun rule engine harga & pajak yang bisa dikonfigurasi tanpa duplikasi fungsi.",
    deepEquation: "partial(f, b=k)(a) ≡ f(a, k)   |   reduce(⊕, [x₁,x₂,x₃], z) = ((z ⊕ x₁) ⊕ x₂) ⊕ x₃",
    deepConcept: "`functools` menyediakan blok bangunan pemrograman fungsional: `partial` mengunci argumen tertentu, `reduce` melipat urutan menjadi satu nilai, dan `lru_cache` meng-cache hasil fungsi murni yang mahal.",
    deepBad: "def ppn11(x): return tambah_pajak(x, 0.11)  # wrapper berulang",
    deepGood: "ppn11 = partial(tambah_pajak, tarif=0.11)",
    skillWeights: {
      corePython: 0.45,
      dataCleaning: 0.0,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.3,
      speedShortcuts: 0.1,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.functools_partial", "py.functools_reduce", "py.lru_cache"],
    estimatedMinutes: 6,
    tags: ["Tier 4", "functools", "Functional"],
  },
  dasarNote: "Dasar: `partial()` untuk mengunci tarif dan `reduce()` dengan initializer aman.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: multi-key sorting menu kafe berdasarkan kategori lalu margin.",
      title: "Multi-Key Sorting Menu Kafe",
      subtitle: "Urutkan menu berdasarkan kategori naik, margin turun, dan kode_menu naik.",
      brief:
        "Urutkan `menu_kafe` memakai `sorted(..., key=...)`: `kategori` naik, margin (`harga_jual - hpp`) turun, lalu `kode_menu` naik. Simpan list `kode_menu` hasilnya ke `urutan_menu`.",
      starterCode: `urutan_menu = []`,
      refCode: `urut = sorted(
    menu_kafe,
    key=lambda m: (m["kategori"], -(m["harga_jual"] - m["hpp"]), m["kode_menu"]),
)
urutan_menu = [m["kode_menu"] for m in urut]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "urutan_menu" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "menu_kafe",
      targetColumns: ["kode_menu", "kategori", "harga_jual", "hpp"],
      logicDisplay: "key = (kategori, -(harga - hpp), kode_menu)",
      construct: "multi-key sorted()",
      hint1: "Gunakan tuple `(kategori, -(harga - hpp), kode_menu)` sebagai kunci `sorted()`.",
      hint2: "Negatifkan nilai margin untuk mengurutkannya menurun sambil menjaga `kategori` tetap naik.",
      hint3: "Struktur: sorted(menu_kafe, key=lambda m: (m['kategori'], -(❬margin❭), m['kode_menu']))",
      pitfall: "Memakai `reverse=True` akan ikut membalik arah urut `kategori` dan `kode_menu`!",
      usecase: "Sorting tabel menu dan katalog multi-kolom.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: memoization dengan @lru_cache pada rekursi Fibonacci/diskon.",
      title: "Memoization dengan @lru_cache",
      subtitle: "Percepat perhitungan rekursif berulang dengan decorator functools.lru_cache.",
      brief:
        "Tulis fungsi rekursif `fib(n)` dengan decorator `@lru_cache(maxsize=None)` (`fib(0)=0`, `fib(1)=1`, `fib(n)=fib(n-1)+fib(n-2)`). Simpan `fib(25)` ke `hasil_fib`.",
      starterCode: `from functools import lru_cache\n# tambahkan @lru_cache\ndef fib(n):\n    return n\nhasil_fib = 0`,
      refCode: `from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

hasil_fib = fib(25)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_fib" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:functools", "hasDecorator", "hasFunctionDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "menu_kafe",
      targetColumns: ["id"],
      logicDisplay: "@lru_cache(maxsize=None)  →  O(2^n) jadi O(n)",
      construct: "@lru_cache decorator",
      hint1: "Tambahkan decorator `@lru_cache(maxsize=None)` tepat di atas `def fib(n):`.",
      hint2: "Gunakan base case `if n < 2: return n`.",
      hint3: "Struktur: @lru_cache(maxsize=None) def fib(n): if n < 2: return n; return fib(n-1) + fib(n-2)",
      pitfall: "Tanpa `@lru_cache`, `fib(35)` melakukan jutaan panggilan ulang yang sangat lambat.",
      usecase: "Caching perhitungan tarif pajak/kurs/pricing yang sering dipanggil berulang.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: functools.reduce untuk menghitung perkalian faktor diskon majemuk.",
      title: "Diskon Majemuk dengan functools.reduce",
      subtitle: "Lipat daftar faktor diskon beruntun menggunakan reduce dan round.",
      brief:
        "Tulis fungsi `harga_setelah_diskon_beruntun(harga_awal, diskon_pcts)` memakai `functools.reduce` yang mengalikan `harga_awal` dengan `(1 - d / 100)` untuk tiap `d` di `diskon_pcts`, lalu kembalikan `round(...)`.",
      starterCode: `from functools import reduce\ndef harga_setelah_diskon_beruntun(harga_awal, diskon_pcts):\n    return harga_awal`,
      refCode: `from functools import reduce

def harga_setelah_diskon_beruntun(harga_awal, diskon_pcts):
    hasil = reduce(lambda acc, d: acc * (1 - d / 100), diskon_pcts, float(harga_awal))
    return round(hasil)`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "harga_setelah_diskon_beruntun",
          testCalls: [
            [100000, [10, 20]],
            [200000, [50, 10]],
            [50000, []],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["import:functools", "call:reduce", "hasFunctionDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "menu_kafe",
      targetColumns: ["harga_jual"],
      logicDisplay: "round(reduce(lambda acc, d: acc * (1 - d/100), pcts, harga))",
      construct: "functools.reduce() compounding",
      hint1: "Jadikan `float(harga_awal)` sebagai nilai awal `reduce`.",
      hint2: "Di tiap langkah, kalikan akumulator `acc` dengan `(1 - d / 100)`.",
      hint3: "Struktur: reduce(lambda acc, d: acc * (1 - d / 100), diskon_pcts, float(harga_awal))",
      pitfall: "Diskon 10% + 20% majemuk bukan 30%, melainkan 28% (0.9 × 0.8 = 0.72)!",
      usecase: "Menghitung harga promo bertingkat (diskon toko + voucher bank).",
    },
  ],
  dynamic: {
    note: "Skenario partial+reduce dinamis ({{seedTag}}) dengan tarif {{tarifPct}}%.",
    title: "partial + reduce Tarif {{tarifPct}}% (Dinamis #{{seedTag}})",
    brief:
      "Dataset kafe diacak ({{seedTag}}). Hitung `total_dengan_ppn` memakai `partial` dan `reduce` dengan `tarif={{tarifDec}}`.",
    construct: "functools.partial + reduce",
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["qty", "harga_satuan", "diskon_unit", "status"],
    pitfall: "Gunakan tarif `{{tarifDec}}`.",
    usecase: "Pipeline kalkulasi pajak modular.",
    hint1: "Kunci `tarif={{tarifDec}}` dengan `partial()`.",
    hint2: "Jumlahkan menggunakan `reduce(..., 0.0)` dan bulatkan dengan `round()`.",
    hint3: "Struktur: f = partial(tambah_pajak, tarif={{tarifDec}}); round(reduce(lambda a, b: a + b, ❬list❭, 0.0))",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m42:${seed}`));
      const tarifPct = [10, 11, 12][Math.floor(rng() * 3)];
      const tarifDec = `0.${tarifPct}`;
      return {
        params: { tarifPct, tarifDec },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from functools import partial, reduce\ndef tambah_pajak(nilai, tarif=${tarifDec}):\n    return nilai * (1 + tarif)\ntotal_dengan_ppn = 0`,
        refCode: `from functools import partial, reduce

def tambah_pajak(nilai, tarif=${tarifDec}):
    return nilai * (1 + tarif)

hitung_harga_ppn = partial(tambah_pajak, tarif=${tarifDec})
nilai_lunas = [
    hitung_harga_ppn(o["qty"] * (o["harga_satuan"] - o["diskon_unit"]))
    for o in pesanan_kafe
    if o["status"] == "Lunas"
]
total_dengan_ppn = round(reduce(lambda a, b: a + b, nilai_lunas, 0.0))`,
        logicDisplay: `tarif=${tarifDec}`,
      };
    },
  },
};
