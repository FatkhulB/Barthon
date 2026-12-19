import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m55Bundle: CompactMissionBundle = {
  def: {
    id: "t5-55-performa-bigo-vektorisasi",
    tier: 5,
    moduleCode: "5.5",
    datasetId: "warung-kas",
    title: "Performa Algoritma O(n²) → O(n) & Vektorisasi",
    subtitle: "Ubah pencarian bersarang menjadi hash lookup set agar lulus uji penskalaan Big-O.",
    brief:
      "Tulis fungsi `ada_irisan(list_a, list_b)` yang mengembalikan `True` bila ada minimal satu elemen yang sama di kedua list, selain itu `False`. Gunakan `set` agar kompleksitas $O(n + m)$, bukan loop bersarang $O(n \\times m)$.",
    starterCode: `def ada_irisan(list_a, list_b):\n    return False`,
    refCode: `def ada_irisan(list_a, list_b):
    return bool(set(list_a) & set(list_b))`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "ada_irisan",
        testCalls: [
          [[1, 2, 3], [4, 5, 3]],
          [[1, 2], [3, 4]],
          [[], [1]],
        ],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: [],
      complexityBudget: {
        scalingSizes: [20, 120],
        scalingSetupTemplate: `
_bt_a = list(range(n))
_bt_b = list(range(n, 2 * n))
`,
        scalingCallTemplate: `ada_irisan(_bt_a, _bt_b)`,
        maxGrowthRatio: 15,
      },
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["id"],
    logicDisplay: "bool(set(a) & set(b))  # O(n + m), bukan nested loop O(n²)",
    construct: "set intersection O(n)",
    hint1: "Jangan memakai dua loop `for a in list_a: for b in list_b:`.",
    hint2: "Konversi list menjadi `set` agar pengecekan keanggotaan/irisan berjalan $O(1)$ per elemen.",
    hint3: "Struktur: return not set(list_a).isdisjoint(list_b)",
    pitfall: "Loop bersarang membuat waktu naik 36× saat ukuran data baru naik 6× (gagal D5).",
    usecase: "Deteksi duplikasi akun, pencocokan blacklist, dan validasi SKU massal.",
    deepEquation: "O(n × m)  →  O(n + m)   [hash set lookup ≈ O(1)]",
    deepConcept: "Mengganti pencarian linear (`x in list`) di dalam loop dengan `set` atau `dict` adalah optimasi berdampak paling besar di Python sehari-hari.",
    deepBad: "for a in list_a:\n    for b in list_b:\n        if a == b: return True",
    deepGood: "return not set(list_a).isdisjoint(list_b)",
    skillWeights: {
      corePython: 0.25,
      dataCleaning: 0.0,
      pandasAnalytics: 0.1,
      architecturePerformance: 0.6,
      speedShortcuts: 0.05,
      automationEtl: 0.0,
    },
    conceptKeys: ["py.bigo_optimization", "py.set_o1", "pd.vectorization"],
    estimatedMinutes: 7,
    tags: ["Tier 5", "Big-O", "Performa"],
  },
  dasarNote: "Dasar: memangkas kompleksitas `O(n²)` ke `O(n)` dengan hash set.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menghitung frekuensi tercepat memakai collections.Counter.",
      title: "Frekuensi Teratas dengan collections.Counter",
      subtitle: "Hitung elemen paling sering muncul dalam satu lintasan O(n).",
      brief:
        "Gunakan `collections.Counter` pada `metode_bayar` di `transaksi_warung`. Simpan dict `{metode: jumlah}` ke variabel `freq_metode`.",
      starterCode: `from collections import Counter\nfreq_metode = {}`,
      refCode: `from collections import Counter
freq_metode = dict(Counter(t["metode_bayar"] for t in transaksi_warung))`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "freq_metode" },
        expectedOrderMatters: false,
        requiredConstructs: ["import:collections", "call:Counter"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "transaksi_warung",
      targetColumns: ["metode_bayar"],
      logicDisplay: "dict(Counter(t['metode_bayar'] for t in transaksi_warung))",
      construct: "collections.Counter O(n)",
      hint1: "Impor `Counter` dari `collections`.",
      hint2: "Bungkus hasil `Counter(...)` dengan `dict(...)`.",
      hint3: "Struktur: freq_metode = dict(Counter(t['metode_bayar'] for t in transaksi_warung))",
      pitfall: "Memanggil `items.count(x)` di dalam loop membuat perhitungan menjadi O(n²).",
      usecase: "Analisis kata/kategori terpopuler pada jutaan log transaksi.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: deduplikasi dengan mempertahankan urutan asli (O(n)).",
      title: "Deduplikasi Berurutan O(n)",
      subtitle: "Buang duplikat dari list dengan menjaga urutan kemunculan pertama.",
      brief:
        "Tulis fungsi `dedup_urut(items)` berkecepatan $O(n)$ menggunakan `seen = set()` (atau `dict.fromkeys`).",
      starterCode: `def dedup_urut(items):\n    return []`,
      refCode: `def dedup_urut(items):
    return list(dict.fromkeys(items))`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "dedup_urut",
          testCalls: [
            [[3, 1, 2, 1, 3, 4]],
            [["a", "b", "a"]],
            [[]],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: [],
        complexityBudget: {
          scalingSizes: [20, 120],
          scalingSetupTemplate: `_bt_xs = list(range(n)) + list(range(n))`,
          scalingCallTemplate: `dedup_urut(_bt_xs)`,
          maxGrowthRatio: 15,
        },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["id"],
      logicDisplay: "list(dict.fromkeys(items))  # O(n) & preserve order",
      construct: "dict.fromkeys() dedup O(n)",
      hint1: "Jangan gunakan `if x not in hasil:` pada list — itu O(n²).",
      hint2: "Gunakan `list(dict.fromkeys(items))` atau set pendamping `seen`.",
      hint3: "Struktur: return list(dict.fromkeys(items))",
      pitfall: "`list(set(items))` cepat namun menghancurkan urutan asli elemen.",
      usecase: "Membersihkan ID duplikat sambil mempertahankan urutan kronologis.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: mengganti .iterrows() dengan vektorisasi pandas.",
      title: "Refactor .iterrows() → Vektorisasi pandas",
      subtitle: "Hitung laba bersih tiap baris df_penjualan_cabang secara vektor.",
      brief:
        "Salin `df_penjualan_cabang`. Hitung `rasio_margin = (margin / omzet * 100).round(2)` dan `status = np.where(margin >= omzet * 0.45, \"TINGGI\", \"NORMAL\")` secara vektor (dilarang `.iterrows()`). Ambil `[\"id\", \"rasio_margin\", \"status\"]`, urutkan `id` naik ke `df_hasil`.",
      datasetId: "branch-sales",
      starterCode: `import numpy as np\nimport pandas as pd\ndf_hasil = None`,
      refCode: `import numpy as np
import pandas as pd
df = df_penjualan_cabang.copy()
df["rasio_margin"] = (df["margin"] / df["omzet"] * 100).round(2)
df["status"] = np.where(df["margin"] >= df["omzet"] * 0.45, "TINGGI", "NORMAL")
df_hasil = df[["id", "rasio_margin", "status"]].sort_values("id").reset_index(drop=True)`,
      gradingSpec: {
        checkTarget: { kind: "dataframe", name: "df_hasil" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:numpy", "import:pandas", "call:where"],
        forbiddenConstructs: ["usesIterrows"],
        complexityBudget: { forbidIterrows: true },
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "df_penjualan_cabang",
      targetColumns: ["id", "omzet", "margin"],
      logicDisplay: 'np.where(df["margin"] >= df["omzet"] * 0.45, "TINGGI", "NORMAL")',
      construct: "np.where() vectorization",
      hint1: "Jangan gunakan `.iterrows()` untuk membuat label bersyarat.",
      hint2: "Gunakan `np.where(kondisi, 'TINGGI', 'NORMAL')` untuk hasil vektor instan.",
      hint3: "Struktur: df['status'] = np.where(df['margin'] >= df['omzet'] * 0.45, 'TINGGI', 'NORMAL')",
      pitfall: "Loop baris-per-baris di pandas 50–100× lebih lambat dari `np.where()`.",
      usecase: "Scoring ratusan ribu baris pelanggan atau transaksi secara instan.",
    },
  ],
  dynamic: {
    note: "Skenario Big-O dinamis ({{seedTag}}) memeriksa elemen umum dua list.",
    title: "Irisan O(n) — Cek Duplikat (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tulis `ada_irisan(list_a, list_b)` dengan kompleksitas $O(n + m)$ menggunakan `set`.",
    construct: "set intersection O(n)",
    targetDatasetVar: "produk_warung",
    targetColumns: ["id"],
    pitfall: "Hindari nested loop `for a in ...: for b in ...:`.",
    usecase: "Validasi irisan ID skala besar.",
    hint1: "Ubah `list_a` dan `list_b` menjadi `set`.",
    hint2: "Kembalikan `not set(list_a).isdisjoint(list_b)`.",
    hint3: "Struktur: return bool(set(list_a) & set(list_b))",
    buildVariant: (seed, baseDataset) => {
      const ds = buildMutatedListDataset(baseDataset, seed);
      return {
        params: { tag: mulberry32(hashSeed(`m55:${seed}`))().toFixed(2) },
        datasetOverride: ds,
        starterCode: `def ada_irisan(list_a, list_b):\n    return False`,
        refCode: `def ada_irisan(list_a, list_b):
    return not set(list_a).isdisjoint(list_b)`,
        logicDisplay: "not set(a).isdisjoint(b)",
      };
    },
  },
};
