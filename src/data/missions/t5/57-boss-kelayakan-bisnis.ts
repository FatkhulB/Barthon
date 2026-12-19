import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m57Bundle: CompactMissionBundle = {
  def: {
    id: "t5-57-boss-kelayakan-bisnis",
    tier: 5,
    moduleCode: "5.7",
    isBoss: true,
    datasetId: "kpr-finance",
    title: "Boss 5: Model Kelayakan Bisnis + Sensitivitas 2D",
    subtitle: "Integrasikan Decimal NPV, NumPy sensitivity grid, dan rekomendasi layak investasi.",
    brief:
      "Bangun laporan kelayakan `laporan_bisnis` untuk investasi awal `modal = 100_000_000` dengan arus kas `[ -100_000_000, 40_000_000, 50_000_000, 60_000_000 ]` pada tingkat diskonto `10%`: (1) hitung `npv_eksak` (`int` dibulatkan `ROUND_HALF_UP` memakai `Decimal`), (2) bangun matriks sensitivitas 2D `matriks_npv` (`numpy`) untuk `rates = [0.08, 0.10, 0.12]` × `skala_kas = [0.9, 1.0, 1.1]` (`np.round(..., 0).astype(int).tolist()`), dan (3) tentukan `rekomendasi = \"LAYAK\" if npv_eksak > 0 else \"TOLAK\"`.",
    starterCode: `from decimal import Decimal, ROUND_HALF_UP\nimport numpy as np\nlaporan_bisnis = {}`,
    refCode: `from decimal import Decimal, ROUND_HALF_UP
import numpy as np

cashflows = [-100_000_000, 40_000_000, 50_000_000, 60_000_000]
r_dec = Decimal("0.10")
npv_dec = sum(Decimal(str(cf)) / ((Decimal("1") + r_dec) ** t) for t, cf in enumerate(cashflows))
npv_eksak = int(npv_dec.quantize(Decimal("1"), rounding=ROUND_HALF_UP))

rates = np.array([0.08, 0.10, 0.12])[:, None]
scales = np.array([0.9, 1.0, 1.1])[None, :]
mat = np.full((3, 3), float(cashflows[0]))
for t in range(1, len(cashflows)):
    mat = mat + (cashflows[t] * scales) / ((1 + rates) ** t)
matriks_npv = np.round(mat, 0).astype(int).tolist()

laporan_bisnis = {
    "npv_eksak": npv_eksak,
    "matriks_npv": matriks_npv,
    "rekomendasi": "LAYAK" if npv_eksak > 0 else "TOLAK",
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "laporan_bisnis" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:decimal", "import:numpy", "call:Decimal", "call:enumerate"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 5,
    },
    targetDatasetVar: "pinjaman_kpr",
    targetColumns: ["pokok_pinjaman", "bunga_tahunan"],
    logicDisplay: "Decimal NPV + NumPy 3×3 (rate × scale) + rekomendasi LAYAK/TOLAK",
    construct: "Boss Tier 5 Decimal + NumPy model",
    hint1: "Hitung `npv_eksak` menggunakan `Decimal` dan `enumerate(cashflows)`.",
    hint2: "Gunakan NumPy broadcasting `rates[:, None]` dan `scales[None, :]` untuk membangun `matriks_npv` 3×3.",
    hint3: "Struktur: mat = mat + (cashflows[t] * scales) / ((1 + rates) ** t); matriks_npv = np.round(mat, 0).astype(int).tolist()",
    pitfall: "Mengalikan investasi awal `cashflows[0]` dengan `scales` salah karena hanya arus kas masuk yang diskalakan.",
    usecase: "Model studi kelayakan ekspansi cabang lengkap yang siap diekspor ke `.py`/`.ipynb`.",
    deepEquation: "NPV(r, s) = −I₀ + Σₜ₌₁ᵀ (s · CFₜ) / (1 + r)ᵗ",
    deepConcept: "Boss Tier 5 menyatukan ketepatan `Decimal` untuk angka keputusan akhir, kecepatan vektor `numpy` untuk analisis sensitivitas 2D, dan kontrak rekomendasi bisnis yang jelas.",
    deepBad: "Angka tunggal float tanpa matriks sensitivitas risiko.",
    deepGood: "Decimal NPV + matriks sensitivitas 2D rate × scale + rekomendasi eksplisit.",
    skillWeights: {
      corePython: 0.2,
      dataCleaning: 0.05,
      pandasAnalytics: 0.2,
      architecturePerformance: 0.45,
      speedShortcuts: 0.0,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.boss_t5", "py.finance_npv_irr", "np.sensitivity_matrix"],
    estimatedMinutes: 15,
    tags: ["Boss", "Tier 5", "Finance", "NumPy"],
  },
  dasarNote: "Dasar: studi kelayakan bisnis lengkap (Decimal NPV + matriks sensitivitas 3×3).",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menambah evaluasi seluruh pinjaman KPR dalam dict ringkas.",
      title: "Portofolio Cicilan KPR Seluruh Nasabah",
      subtitle: "Hitung PMT Decimal untuk setiap pinjaman di pinjaman_kpr.",
      brief:
        "Hitung `pmt` eksak (`Decimal`, `ROUND_HALF_UP`) untuk tiap pinjaman di `pinjaman_kpr` (urut `id`). Simpan list `jadwal_kpr` berisi `{id, pmt}`.",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\njadwal_kpr = []`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
jadwal_kpr = []
for p in sorted(pinjaman_kpr, key=lambda x: x["id"]):
    pokok = Decimal(str(p["pokok_pinjaman"]))
    r = Decimal(str(p["bunga_tahunan"])) / Decimal("100") / Decimal("12")
    n = int(p["tenor_bulan"])
    f = (Decimal("1") + r) ** n
    pmt = int((pokok * (r * f) / (f - Decimal("1"))).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    jadwal_kpr.append({"id": p["id"], "pmt": pmt})`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "jadwal_kpr" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["id", "pokok_pinjaman", "bunga_tahunan", "tenor_bulan"],
      logicDisplay: "sorted(pinjaman_kpr) → Decimal PMT per id",
      construct: "Decimal batch PMT",
      hint1: "Urutkan `pinjaman_kpr` berdasarkan `id` terlebih dahulu.",
      hint2: "Gunakan `Decimal(str(...))` pada pokok dan bunga tahunan.",
      hint3: "Struktur: for p in sorted(pinjaman_kpr, key=lambda x: x['id']): ❬hitung pmt Decimal❭",
      pitfall: "Tanpa `sorted()`, urutan berubah saat seed `shuffle_order` aktif.",
      usecase: "Daftar angsuran seluruh debitur aktif di sistem kredit.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: dataclass + Protocol + validasi pada laporan proyek.",
      title: "Model Proyek Berbasis @dataclass & Kontrak",
      subtitle: "Validasi modal dan arus kas proyek di __post_init__ sebelum menghitung ROI.",
      brief:
        "Buat `@dataclass(frozen=True) class Proyek` (`nama: str`, `modal: int`, `laba: int`) dengan validasi `modal > 0` di `__post_init__` dan method `roi_pct(self)` (`round(laba / modal * 100, 2)`). Simpan `ringkas_proyek = Proyek('Ekspansi', 200_000_000, 50_000_000).roi_pct()`.",
      starterCode: `from dataclasses import dataclass\nringkas_proyek = 0.0`,
      refCode: `from dataclasses import dataclass

@dataclass(frozen=True)
class Proyek:
    nama: str
    modal: int
    laba: int

    def __post_init__(self):
        if self.modal <= 0:
            raise ValueError("Modal must be positive")

    def roi_pct(self) -> float:
        return round(self.laba / self.modal * 100, 2)

ringkas_proyek = Proyek("Ekspansi", 200_000_000, 50_000_000).roi_pct()`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "ringkas_proyek" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:dataclasses", "hasClassDef", "hasDecorator"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "@dataclass(frozen=True) Proyek + roi_pct()",
      construct: "dataclass + invariant + ROI",
      hint1: "Periksa `if self.modal <= 0: raise ValueError(...)` di `__post_init__`.",
      hint2: "Kembalikan `round(self.laba / self.modal * 100, 2)` dari `roi_pct()`.",
      hint3: "Struktur: @dataclass(frozen=True) class Proyek: ...; def roi_pct(self): return round(...)",
      pitfall: "Tanpa guard `modal <= 0`, modal nol memicu `ZeroDivisionError` tak jelas.",
      usecase: "Evaluasi portofolio investasi dengan tipe objek tervalidasi.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: gabungkan deepcopy, set O(n), dan laporan kelayakan.",
      title: "Audit Kelayakan & Skenario Layak (Count)",
      subtitle: "Hitung berapa dari 9 skenario sensitivitas 2D yang menghasilkan NPV positif.",
      brief:
        "Dari matriks sensitivitas `mat` (`cashflows = [-100_000_000, 40_000_000, 50_000_000, 60_000_000]`, `rates = [0.08, 0.10, 0.12]`, `scales = [0.9, 1.0, 1.1]`), hitung `jumlah_layak = int((mat > 0).sum())` dan `npv_min = int(np.round(mat.min(), 0))` serta `npv_max = int(np.round(mat.max(), 0))` ke dict `ringkasan_skenario`.",
      starterCode: `import numpy as np\nringkasan_skenario = {}`,
      refCode: `import numpy as np
cashflows = [-100_000_000, 40_000_000, 50_000_000, 60_000_000]
rates = np.array([0.08, 0.10, 0.12])[:, None]
scales = np.array([0.9, 1.0, 1.1])[None, :]
mat = np.full((3, 3), float(cashflows[0]))
for t in range(1, len(cashflows)):
    mat = mat + (cashflows[t] * scales) / ((1 + rates) ** t)
ringkasan_skenario = {
    "jumlah_layak": int((mat > 0).sum()),
    "npv_min": int(np.round(mat.min(), 0)),
    "npv_max": int(np.round(mat.max(), 0)),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "ringkasan_skenario" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:numpy"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "jumlah_layak = int((mat > 0).sum())",
      construct: "NumPy scenario threshold count",
      hint1: "Bentuk `mat` 3×3 memakai broadcasting `rates[:, None]` dan `scales[None, :]`.",
      hint2: "Gunakan `(mat > 0).sum()` untuk menghitung skenario positif.",
      hint3: "Struktur: {'jumlah_layak': int((mat > 0).sum()), 'npv_min': ..., 'npv_max': ...}",
      pitfall: "Konversi semua hasil NumPy ke `int(...)` Python standar.",
      usecase: "Uji ketahanan proyek (stress-test) terhadap kenaikan bunga dan penurunan omzet.",
    },
  ],
  dynamic: {
    note: "Skenario Boss 5 dinamis ({{seedTag}}) dengan modal awal Rp {{modal}}.",
    title: "Kelayakan Modal {{modal}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset keuangan diacak ({{seedTag}}). Jalankan model kelayakan Boss 5 dengan investasi awal `-{{modal}}` (arus kas masuk tetap `[40_000_000, 50_000_000, 60_000_000]`). Simpan ke `laporan_bisnis`.",
    construct: "Boss Tier 5 Decimal + NumPy",
    targetDatasetVar: "pinjaman_kpr",
    targetColumns: ["pokok_pinjaman"],
    pitfall: "Gunakan investasi awal `-{{modal}}`.",
    usecase: "Simulasi kelayakan investasi dinamis.",
    hint1: "Pasang `cashflows = [-{{modal}}, 40_000_000, 50_000_000, 60_000_000]`.",
    hint2: "Hitung `npv_eksak` (Decimal) dan `matriks_npv` (NumPy 3×3).",
    hint3: "Struktur: cashflows = [-{{modal}}, ...]; rekomendasi = 'LAYAK' if npv_eksak > 0 else 'TOLAK'",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m57:${seed}`));
      const modal = [100_000_000, 120_000_000, 140_000_000][Math.floor(rng() * 3)];
      return {
        params: { modal },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from decimal import Decimal, ROUND_HALF_UP\nimport numpy as np\nlaporan_bisnis = {}`,
        refCode: `from decimal import Decimal, ROUND_HALF_UP
import numpy as np

cashflows = [-${modal}, 40_000_000, 50_000_000, 60_000_000]
r_dec = Decimal("0.10")
npv_dec = sum(Decimal(str(cf)) / ((Decimal("1") + r_dec) ** t) for t, cf in enumerate(cashflows))
npv_eksak = int(npv_dec.quantize(Decimal("1"), rounding=ROUND_HALF_UP))

rates = np.array([0.08, 0.10, 0.12])[:, None]
scales = np.array([0.9, 1.0, 1.1])[None, :]
mat = np.full((3, 3), float(cashflows[0]))
for t in range(1, len(cashflows)):
    mat = mat + (cashflows[t] * scales) / ((1 + rates) ** t)
matriks_npv = np.round(mat, 0).astype(int).tolist()

laporan_bisnis = {
    "npv_eksak": npv_eksak,
    "matriks_npv": matriks_npv,
    "rekomendasi": "LAYAK" if npv_eksak > 0 else "TOLAK",
}`,
        logicDisplay: `modal = ${modal}`,
      };
    },
  },
};
