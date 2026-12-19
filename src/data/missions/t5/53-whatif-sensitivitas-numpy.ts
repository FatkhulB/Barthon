import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m53Bundle: CompactMissionBundle = {
  def: {
    id: "t5-53-whatif-sensitivitas-numpy",
    tier: 5,
    moduleCode: "5.3",
    datasetId: "kpr-finance",
    title: "What-If & Matriks Sensitivitas 2D (numpy)",
    subtitle: "Bangun grid 2D suku bunga × tenor secara vektor memakai broadcasting NumPy.",
    brief:
      "Gunakan `numpy as np` untuk menghitung matriks cicilan bulanan 2D bagi pokok `P = 500_000_000`, `rates = np.array([0.06, 0.08, 0.10])[:, None] / 12` (3 baris) dan `tenors = np.array([120, 180, 240])[None, :]` (3 kolom). Bulatkan dengan `np.round(..., 0).astype(int).tolist()` ke variabel `matriks_pmt`.",
    starterCode: `import numpy as np\nmatriks_pmt = []`,
    refCode: `import numpy as np
pokok = 500_000_000
r = np.array([0.06, 0.08, 0.10])[:, None] / 12
n = np.array([120, 180, 240])[None, :]
faktor = (1 + r) ** n
matriks_pmt = np.round(pokok * (r * faktor) / (faktor - 1), 0).astype(int).tolist()`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "matriks_pmt" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:numpy"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "pinjaman_kpr",
    targetColumns: ["pokok_pinjaman", "bunga_tahunan", "tenor_bulan"],
    logicDisplay: "r[:, None]  (3×1)  ×  n[None, :]  (1×3)  →  matriks 3×3",
    construct: "NumPy 2D broadcasting",
    hint1: "Bentuk kolom vektor dengan `[:, None]` dan baris vektor dengan `[None, :]`.",
    hint2: "Terapkan rumus anuitas langsung ke array 2D tanpa loop `for`.",
    hint3: "Struktur: r = np.array(...)[:, None] / 12; n = np.array(...)[None, :]; np.round(..., 0).astype(int).tolist()",
    pitfall: "Tanpa dimensi `None`, `r` dan `n` hanya menghasilkan vektor 1D berisi 3 angka.",
    usecase: "Tabel sensitivitas harga × volume dan bunga × tenor di financial modeling.",
    deepEquation: "Shape (3,1) ⊕ Shape (1,3) → Shape (3,3)  [broadcasting C-level]",
    deepConcept: "NumPy *broadcasting* menyilangkan dua sumbu parameter menjadi matriks skenario 2D dalam satu ekspresi tanpa loop Python bersarang.",
    deepBad: "for r in rates: for n in tenors: ...  # nested Python loop",
    deepGood: "r = rates[:, None] / 12; n = tenors[None, :]; pmt = pokok * (r*(1+r)**n)/((1+r)**n - 1)",
    skillWeights: {
      corePython: 0.2,
      dataCleaning: 0.0,
      pandasAnalytics: 0.3,
      architecturePerformance: 0.4,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["np.broadcasting_2d", "np.sensitivity_matrix", "py.what_if"],
    estimatedMinutes: 7,
    tags: ["Tier 5", "NumPy", "Sensitivitas"],
  },
  dasarNote: "Dasar: matriks sensitivitas KPR 3×3 menggunakan NumPy broadcasting.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: matriks laba harga × volume untuk produk UMKM.",
      title: "Matriks Sensitivitas Laba (Harga × Volume)",
      subtitle: "Hitung grid laba = (harga - biaya) × volume secara vektor.",
      brief:
        "Dengan `biaya = 8000`, `harga = np.array([12000, 15000, 18000])[:, None]`, dan `volume = np.array([100, 200, 300])[None, :]`, hitung matriks laba `matriks_laba = ((harga - biaya) * volume).tolist()`.",
      starterCode: `import numpy as np\nmatriks_laba = []`,
      refCode: `import numpy as np
biaya = 8000
harga = np.array([12000, 15000, 18000])[:, None]
volume = np.array([100, 200, 300])[None, :]
matriks_laba = ((harga - biaya) * volume).tolist()`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "matriks_laba" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:numpy"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "((harga[:,None] - biaya) * volume[None,:]).tolist()",
      construct: "NumPy 2D outer grid",
      hint1: "Pastikan `harga` berdimensi `(3, 1)` dan `volume` berdimensi `(1, 3)`.",
      hint2: "Konversi hasil ke list Python memakai `.tolist()`.",
      hint3: "Struktur: matriks_laba = ((harga - biaya) * volume).tolist()",
      pitfall: "Lupa `.tolist()` mengembalikan `ndarray`, bukan `list` bersarang.",
      usecase: "Simulasi break-even point dan strategi harga jual.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: goal seek titik impas (BEP) vektor.",
      title: "Goal Seek Harga Minimum (Target Laba)",
      subtitle: "Cari harga jual pertama di array yang menghasilkan laba ≥ target.",
      brief:
        "Diberikan `harga = np.arange(10000, 31000, 1000)`, `biaya = 8000`, `qty = 100`, `fixed = 500000`. Hitung `laba = (harga - biaya) * qty - fixed`, lalu temukan harga terkecil yang memberi `laba >= 1000000` menggunakan boolean mask NumPy dan simpan `int(...)` ke `harga_bep`.",
      starterCode: `import numpy as np\nharga_bep = 0`,
      refCode: `import numpy as np
harga = np.arange(10000, 31000, 1000)
laba = (harga - 8000) * 100 - 500000
harga_bep = int(harga[laba >= 1_000_000][0])`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "harga_bep" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:numpy"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "harga[laba >= 1_000_000][0]",
      construct: "NumPy boolean goal seek",
      hint1: "Buat array kandidat harga dengan `np.arange(10000, 31000, 1000)`.",
      hint2: "Saring memakai `harga[laba >= 1_000_000]` dan ambil elemen pertama `[0]`.",
      hint3: "Struktur: harga_bep = int(harga[laba >= 1_000_000][0])",
      pitfall: "Mengambil `np.int64` tanpa `int(...)` bisa bermasalah saat serialisasi JSON.",
      usecase: "Penentuan harga jual minimal untuk mencapai target laba bersih.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: statistik ringkas matriks (min, max, mean) dengan NumPy.",
      title: "Ringkasan Statistik Matriks Skenario",
      subtitle: "Hitung nilai terbaik, terburuk, dan rata-rata dari seluruh sel matriks PMT.",
      brief:
        "Dari matriks PMT 3×3 (`pokok = 400_000_000`, bunga `[0.06, 0.08, 0.10]`, tenor `[120, 180, 240]`), simpan dict `ringkasan_pmt` berisi `min`, `max`, dan `mean` (semua dibulatkan ke `int`).",
      starterCode: `import numpy as np\nringkasan_pmt = {}`,
      refCode: `import numpy as np
pokok = 400_000_000
r = np.array([0.06, 0.08, 0.10])[:, None] / 12
n = np.array([120, 180, 240])[None, :]
f = (1 + r) ** n
mat = pokok * (r * f) / (f - 1)
ringkasan_pmt = {
    "min": int(np.round(mat.min(), 0)),
    "max": int(np.round(mat.max(), 0)),
    "mean": int(np.round(mat.mean(), 0)),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "ringkasan_pmt" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:numpy"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "mat.min() / mat.max() / mat.mean()",
      construct: "NumPy matrix aggregations",
      hint1: "Hitung `mat` secara 2D terlebih dahulu menggunakan broadcasting.",
      hint2: "Gunakan `.min()`, `.max()`, `.mean()` dan konversi ke `int(np.round(..., 0))`.",
      hint3: "Struktur: {'min': int(np.round(mat.min(), 0)), ...}",
      pitfall: "Menggunakan `sum(mat)` pada array 2D menjumlahkan per kolom, bukan seluruh sel!",
      usecase: "Menyajikan rentang cicilan terbaik/terburuk untuk negosiasi bank.",
    },
  ],
  dynamic: {
    note: "Skenario sensitivitas dinamis ({{seedTag}}) untuk pokok Rp {{pokok}}.",
    title: "Matriks PMT Pokok {{pokok}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset keuangan diacak ({{seedTag}}). Hitung matriks PMT 3×3 `matriks_pmt` dengan NumPy untuk pokok `{{pokok}}`.",
    construct: "NumPy 2D broadcasting",
    targetDatasetVar: "pinjaman_kpr",
    targetColumns: ["pokok_pinjaman"],
    pitfall: "Gunakan `pokok = {{pokok}}`.",
    usecase: "Tabel sensitivitas KPR untuk berbagai plafon pinjaman.",
    hint1: "Pakai `[:, None]` dan `[None, :]`.",
    hint2: "Hitung dengan `pokok = {{pokok}}` dan `.tolist()`.",
    hint3: "Struktur: pokok = {{pokok}}; matriks_pmt = np.round(..., 0).astype(int).tolist()",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m53:${seed}`));
      const pokok = [300_000_000, 500_000_000, 750_000_000][Math.floor(rng() * 3)];
      return {
        params: { pokok },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `import numpy as np\nmatriks_pmt = []`,
        refCode: `import numpy as np
pokok = ${pokok}
r = np.array([0.06, 0.08, 0.10])[:, None] / 12
n = np.array([120, 180, 240])[None, :]
faktor = (1 + r) ** n
matriks_pmt = np.round(pokok * (r * faktor) / (faktor - 1), 0).astype(int).tolist()`,
        logicDisplay: `pokok = ${pokok}`,
      };
    },
  },
};
