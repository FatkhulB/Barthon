import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t4m41Bundle: CompactMissionBundle = {
  def: {
    id: "t4-41-generators-itertools",
    tier: 4,
    moduleCode: "4.1",
    datasetId: "warung-kas",
    title: "Generators (yield) & itertools",
    subtitle: "Gunakan yield untuk memproses aliran kas harian secara lazy tanpa menumpuk list besar.",
    brief:
      "Tulis fungsi generator `arus_omzet(rows)` menggunakan `yield` yang mengeluarkan `r[\"omzet_tunai\"] + r[\"omzet_qris\"]` satu per satu. Hitung `total_streaming = sum(arus_omzet(kas_harian))`.",
    starterCode: `def arus_omzet(rows):\n    # gunakan yield\n    pass\ntotal_streaming = 0`,
    refCode: `def arus_omzet(rows):
    for r in rows:
        yield r["omzet_tunai"] + r["omzet_qris"]

total_streaming = sum(arus_omzet(kas_harian))`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "total_streaming" },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef", "hasGenerator"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "kas_harian",
    targetColumns: ["omzet_tunai", "omzet_qris"],
    logicDisplay: "def arus_omzet(rows): for r in rows: yield tunai + qris",
    construct: "generator function (yield)",
    hint1: "Jangan mengembalikan `[...]` langsung; hasilkan nilai satu per satu dengan `yield`.",
    hint2: "Iterasi `rows` di dalam `def arus_omzet(rows):` dan panggil `yield r['omzet_tunai'] + r['omzet_qris']`.",
    hint3: "Struktur: def arus_omzet(rows): for r in rows: yield ❬omzet❭; total_streaming = sum(arus_omzet(kas_harian))",
    pitfall: "Mengembalikan `list` menampung semua data di memori sekaligus (gagal D2 karena tidak memakai `yield`).",
    usecase: "Streaming log transaksi gigabyte tanpa memicu Out-Of-Memory.",
    deepEquation: "yield → O(1) memori tambahan (lazy evaluation)",
    deepConcept: "Fungsi generator berhenti sejenak di setiap `yield` dan melanjutkan saat nilai berikutnya diminta. Dikombinasikan dengan `itertools`, pipeline data menjadi hemat memori dan composable.",
    deepBad: "return [r['omzet_tunai'] + r['omzet_qris'] for r in rows]  # semua di RAM",
    deepGood: "for r in rows:\n    yield r['omzet_tunai'] + r['omzet_qris']",
    skillWeights: {
      corePython: 0.45,
      dataCleaning: 0.05,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.25,
      speedShortcuts: 0.05,
      automationEtl: 0.15,
    },
    conceptKeys: ["py.generator_yield", "py.itertools", "py.lazy_streaming"],
    estimatedMinutes: 6,
    tags: ["Tier 4", "Generator", "itertools"],
  },
  dasarNote: "Dasar: generator `yield` untuk agregasi streaming hemat memori.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: itertools.accumulate untuk saldo berjalan harian.",
      title: "Saldo Berjalan dengan itertools.accumulate",
      subtitle: "Hitung running total omzet harian secara lazy setelah diurutkan berdasarkan tanggal.",
      brief:
        "Urutkan `kas_harian` berdasarkan `tanggal` naik. Gunakan `itertools.accumulate` untuk menghitung saldo berjalan omzet (`omzet_tunai + omzet_qris`) dan simpan sebagai list `saldo_berjalan`.",
      starterCode: `import itertools\nsaldo_berjalan = []`,
      refCode: `import itertools
urut = sorted(kas_harian, key=lambda x: x["tanggal"])
omzet_gen = (k["omzet_tunai"] + k["omzet_qris"] for k in urut)
saldo_berjalan = list(itertools.accumulate(omzet_gen))`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "saldo_berjalan" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:itertools", "call:accumulate"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "kas_harian",
      targetColumns: ["tanggal", "omzet_tunai", "omzet_qris"],
      logicDisplay: "list(itertools.accumulate(omzet_gen))",
      construct: "itertools.accumulate()",
      hint1: "Urutkan `kas_harian` berdasarkan `tanggal` terlebih dahulu.",
      hint2: "Kirim generator expression omzet ke `itertools.accumulate(...)` lalu bungkus `list()`.",
      hint3: "Struktur: list(itertools.accumulate(k['omzet_tunai'] + k['omzet_qris'] for k in urut))",
      pitfall: "Lupa mengurutkan tanggal membuat saldo berjalan teracak pada seed `shuffle_order`.",
      usecase: "Buku besar kas berjalan tanpa menulis loop akumulator manual.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: itertools.islice untuk mengambil batch pertama dari generator.",
      title: "Sampling Stream dengan itertools.islice",
      subtitle: "Ambil 3 harga produk pertama dari generator tanpa mengonsumsi seluruh koleksi.",
      brief:
        "Urutkan `produk_warung` berdasarkan `kode` naik. Buat generator harga lalu ambil 3 item pertama memakai `itertools.islice(..., 3)` ke list `tiga_pertama`.",
      starterCode: `import itertools\ntiga_pertama = []`,
      refCode: `import itertools
urut = sorted(produk_warung, key=lambda p: p["kode"])
harga_gen = (p["harga"] for p in urut)
tiga_pertama = list(itertools.islice(harga_gen, 3))`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "tiga_pertama" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:itertools", "call:islice"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["kode", "harga"],
      logicDisplay: "list(itertools.islice(gen, 3))",
      construct: "itertools.islice()",
      hint1: "Generator tidak mendukung slicing `gen[:3]`, jadi pakai `itertools.islice(gen, 3)`.",
      hint2: "Urutkan berdasarkan `kode` agar tahan `shuffle_order`.",
      hint3: "Struktur: tiga_pertama = list(itertools.islice((p['harga'] for p in urut), 3))",
      pitfall: "Mengubah generator menjadi `list(gen)[:3]` memboroskan memori untuk data besar.",
      usecase: "Preview cepat N baris pertama dari stream file CSV atau API.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: itertools.chain menggabung beberapa daftar kode tanpa salinan sementara.",
      title: "Stream Gabungan dengan itertools.chain",
      subtitle: "Satukan kode produk warung dan kode pesanan kafe tanpa operator +.",
      brief:
        "Urutkan `produk_warung` (`kode`) dan `transaksi_warung` (`tanggal`). Gunakan `itertools.chain` untuk menggabung generator kode produk dan generator tanggal transaksi menjadi satu list `stream_gabung`.",
      starterCode: `import itertools\nstream_gabung = []`,
      refCode: `import itertools
gen_kode = (p["kode"] for p in sorted(produk_warung, key=lambda x: x["kode"]))
gen_tgl = (t["tanggal"] for t in sorted(transaksi_warung, key=lambda x: (x["tanggal"], x["id"])))
stream_gabung = list(itertools.chain(gen_kode, gen_tgl))`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "stream_gabung" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:itertools", "call:chain"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["kode"],
      logicDisplay: "list(itertools.chain(gen_kode, gen_tgl))",
      construct: "itertools.chain()",
      hint1: "Kirim dua generator ke `itertools.chain(gen_a, gen_b)`.",
      hint2: "Urutkan masing-masing sumber sebelum mengiterasi agar tahan `shuffle_order`.",
      hint3: "Struktur: stream_gabung = list(itertools.chain(❬gen_kode❭, ❬gen_tgl❭))",
      pitfall: "Menggabung list besar dengan `a + b` mengalokasikan memori ganda.",
      usecase: "Mengalirkan log dari beberapa shard/cabang sebagai satu stream tunggal.",
    },
  ],
  dynamic: {
    note: "Skenario generator dinamis ({{seedTag}}) dengan bonus {{bonus}} per hari.",
    title: "Stream Omzet + Bonus Rp {{bonus}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tulis generator `arus_omzet(rows)` yang meng-`yield` `omzet_tunai + omzet_qris + {{bonus}}`, lalu hitung `total_streaming = sum(arus_omzet(kas_harian))`.",
    construct: "generator function (yield)",
    targetDatasetVar: "kas_harian",
    targetColumns: ["omzet_tunai", "omzet_qris"],
    pitfall: "Tambahkan `{{bonus}}` pada setiap nilai yang di-`yield`.",
    usecase: "Pipeline streaming dengan penyesuaian insentif harian.",
    hint1: "Gunakan kata kunci `yield` di dalam `def arus_omzet(rows):`.",
    hint2: "Tambahkan `{{bonus}}` sebelum di-`sum()`.",
    hint3: "Struktur: def arus_omzet(rows): for r in rows: yield r['omzet_tunai'] + r['omzet_qris'] + {{bonus}}",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m41:${seed}`));
      const bonus = [0, 5000, 10000][Math.floor(rng() * 3)];
      return {
        params: { bonus },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def arus_omzet(rows):\n    pass\ntotal_streaming = 0`,
        refCode: `def arus_omzet(rows):
    for r in rows:
        yield r["omzet_tunai"] + r["omzet_qris"] + ${bonus}

total_streaming = sum(arus_omzet(kas_harian))`,
        logicDisplay: `yield tunai + qris + ${bonus}`,
      };
    },
  },
};
