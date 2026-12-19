import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m52Bundle: CompactMissionBundle = {
  def: {
    id: "t5-52-finansial-eksak-decimal",
    tier: 5,
    moduleCode: "5.2",
    datasetId: "kpr-finance",
    title: "Pemodelan Finansial Eksak (PMT / NPV / IRR)",
    subtitle: "Hitung cicilan KPR (PMT) dan NPV secara presisi menggunakan modul Decimal.",
    brief:
      "Gunakan `Decimal` dan `ROUND_HALF_UP` untuk menghitung angsuran bulanan `pmt` dari `p = pinjaman_kpr[0]` dengan rumus anuitas `PMT = P * r * (1+r)^n / ((1+r)^n - 1)` di mana `r = bunga_tahunan / 100 / 12` dan `n = tenor_bulan`. Bulatkan hasil ke Rupiah bulat (`int`) dan simpan ke variabel `pmt`.",
    starterCode: `from decimal import Decimal, ROUND_HALF_UP\np = pinjaman_kpr[0]\npmt = 0`,
    refCode: `from decimal import Decimal, ROUND_HALF_UP
p = pinjaman_kpr[0]
pokok = Decimal(str(p["pokok_pinjaman"]))
r = Decimal(str(p["bunga_tahunan"])) / Decimal("100") / Decimal("12")
n = int(p["tenor_bulan"])
faktor = (Decimal("1") + r) ** n
pmt_dec = pokok * (r * faktor) / (faktor - Decimal("1"))
pmt = int(pmt_dec.quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "pmt" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:decimal", "call:Decimal"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "pinjaman_kpr",
    targetColumns: ["pokok_pinjaman", "bunga_tahunan", "tenor_bulan"],
    logicDisplay: "PMT = P · r · (1+r)ⁿ / ((1+r)ⁿ − 1)  [Decimal]",
    construct: "Decimal PMT anuitas",
    hint1: "Konversi `pokok_pinjaman` dan `bunga_tahunan` ke `Decimal(str(...))`.",
    hint2: "Hitung `faktor = (Decimal('1') + r) ** n` lalu bulatkan dengan `ROUND_HALF_UP`.",
    hint3: "Struktur: pmt_dec = pokok * (r * faktor) / (faktor - Decimal('1'))",
    pitfall: "Menggunakan float biasa pada bunga majemuk ratusan bulan menimbulkan drift pembulatan.",
    usecase: "Kalkulator simulasi KPR, kredit kendaraan, dan jadwal amortisasi perbankan.",
    deepEquation: "PMT = P · [r(1+r)ⁿ] / [(1+r)ⁿ − 1]",
    deepConcept: "Rumus anuitas menyamakan nilai kini (PV) seluruh cicilan masa depan dengan pokok pinjaman. Menggunakan `Decimal` menjaga konsistensi hingga satuan Rupiah terakhir.",
    deepBad: "r = p['bunga_tahunan'] / 100 / 12  # float IEEE-754",
    deepGood: "r = Decimal(str(p['bunga_tahunan'])) / Decimal('100') / Decimal('12')",
    skillWeights: {
      corePython: 0.35,
      dataCleaning: 0.05,
      pandasAnalytics: 0.1,
      architecturePerformance: 0.4,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.finance_pmt", "py.finance_npv_irr", "py.decimal_exact"],
    estimatedMinutes: 8,
    tags: ["Tier 5", "Finance", "Decimal"],
  },
  dasarNote: "Dasar: rumus cicilan KPR `PMT` berbasis `Decimal` dan `ROUND_HALF_UP`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menghitung Net Present Value (NPV) arus kas proyek.",
      title: "Net Present Value (NPV) Berbasis Decimal",
      subtitle: "Diskontokan aliran kas tahunan untuk menentukan kelayakan proyek.",
      brief:
        "Tulis fungsi `hitung_npv(rate_str, cashflows)` memakai `Decimal` yang menghitung `sum(Decimal(str(cf)) / (1 + r) ** t)` untuk `t = 0..n-1` dan mengembalikan `int` dibulatkan `ROUND_HALF_UP`.",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\ndef hitung_npv(rate_str, cashflows):\n    return 0`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP

def hitung_npv(rate_str, cashflows):
    r = Decimal(str(rate_str))
    total = Decimal("0")
    for t, cf in enumerate(cashflows):
        total += Decimal(str(cf)) / ((Decimal("1") + r) ** t)
    return int(total.quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "hitung_npv",
          testCalls: [
            ["0.10", [-100000000, 40000000, 50000000, 60000000]],
            ["0.12", [-50000000, 20000000, 20000000, 20000000]],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "call:enumerate"],
        forbiddenConstructs: ["hasRangeLen"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "NPV = Σ CFₜ / (1 + r)ᵗ",
      construct: "Decimal NPV + enumerate",
      hint1: "Gunakan `enumerate(cashflows)` (hindari `range(len(...))`).",
      hint2: "Bagi setiap `Decimal(str(cf))` dengan `(Decimal('1') + r) ** t`.",
      hint3: "Struktur: for t, cf in enumerate(cashflows): total += Decimal(str(cf)) / ((Decimal('1') + r) ** t)",
      pitfall: "Memulai `t` dari 1 padahal investasi awal `CF₀` terjadi di `t = 0`.",
      usecase: "Evaluasi kelayakan investasi buka cabang atau pembelian mesin.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: Future Value (FV) tabungan bulanan.",
      title: "Future Value (FV) Tabungan Rutin",
      subtitle: "Proyeksikan saldo masa depan setoran bulanan dengan bunga majemuk Decimal.",
      brief:
        "Tulis `hitung_fv(setoran, bunga_tahunan, bulan)` dengan `Decimal`: `r = bunga_tahunan/100/12`, `FV = setoran * (((1+r)**n - 1) / r)`, dibulatkan `ROUND_HALF_UP` ke `int`.",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\ndef hitung_fv(setoran, bunga_tahunan, bulan):\n    return 0`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP

def hitung_fv(setoran, bunga_tahunan, bulan):
    s = Decimal(str(setoran))
    r = Decimal(str(bunga_tahunan)) / Decimal("100") / Decimal("12")
    n = int(bulan)
    if r == 0:
        return int((s * n).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    fv = s * (((Decimal("1") + r) ** n - Decimal("1")) / r)
    return int(fv.quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "hitung_fv",
          testCalls: [
            [1000000, "6.0", 24],
            [2500000, "0.0", 12],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["bunga_tahunan"],
      logicDisplay: "FV = S · ((1+r)ⁿ − 1) / r",
      construct: "Decimal FV + zero-rate guard",
      hint1: "Tambahkan guard `if r == 0:` agar tidak terkena `ZeroDivisionError`.",
      hint2: "Bulatkan hasil akhir ke Rupiah bulat memakai `ROUND_HALF_UP`.",
      hint3: "Struktur: fv = s * (((Decimal('1') + r) ** n - Decimal('1')) / r)",
      pitfall: "Tanpa guard `r == 0`, bunga 0% langsung melempar `ZeroDivisionError`.",
      usecase: "Perencanaan dana pendidikan dan dana darurat rutin bulanan.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: mencari IRR dengan metode bisection hingga konvergen.",
      title: "Internal Rate of Return (IRR) via Bisection",
      subtitle: "Cari tingkat diskonto saat NPV == 0 menggunakan metode bagi dua.",
      brief:
        "Tulis fungsi `cari_irr(cashflows)` yang mencari tingkat bunga `r` di rentang `[0.0, 1.0]` sehingga `NPV(r) ≈ 0` menggunakan bisection (60 iterasi) dan mengembalikan `round(mid * 100, 2)` (persen).",
      starterCode: `from decimal import Decimal\ndef cari_irr(cashflows):\n    return 0.0`,
      refCode: `from decimal import Decimal

def cari_irr(cashflows):
    def _npv(rate):
        return sum(Decimal(str(cf)) / ((Decimal("1") + rate) ** t) for t, cf in enumerate(cashflows))
    lo = Decimal("0")
    hi = Decimal("1")
    for _ in range(60):
        mid = (lo + hi) / Decimal("2")
        if _npv(mid) > 0:
            lo = mid
        else:
            hi = mid
    return round(float((lo + hi) / Decimal("2")) * 100, 2)`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "cari_irr",
          testCalls: [
            [[-100, 60, 60]],
            [[-1000, 400, 400, 400]],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "hasFunctionDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "pinjaman_kpr",
      targetColumns: ["pokok_pinjaman"],
      logicDisplay: "bisection [lo, hi]: NPV(mid) > 0 → lo = mid else hi = mid",
      construct: "Decimal bisection IRR solver",
      hint1: "Buat helper `_npv(rate)` berbasis `Decimal` di dalam `cari_irr`.",
      hint2: "Jalankan loop bisection 60 iterasi pada `[0, 1]` dan kembalikan persen 2 desimal.",
      hint3: "Struktur: if _npv(mid) > 0: lo = mid else: hi = mid",
      pitfall: "Arah update `lo`/`hi` terbalik jika mengira `_npv` naik saat bunga naik.",
      usecase: "Mengukur imbal hasil tahunan (IRR) proyek ekspansi usaha.",
    },
  ],
  dynamic: {
    note: "Skenario KPR dinamis ({{seedTag}}) untuk pinjaman indeks {{idx}}.",
    title: "PMT KPR Pinjaman #{{idx}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset keuangan diacak ({{seedTag}}). Hitung cicilan bulanan `pmt` berbasis `Decimal` untuk `pinjaman_kpr[{{idx}}]`.",
    construct: "Decimal PMT anuitas",
    targetDatasetVar: "pinjaman_kpr",
    targetColumns: ["pokok_pinjaman", "bunga_tahunan", "tenor_bulan"],
    pitfall: "Ambil elemen indeks `{{idx}}` dari `pinjaman_kpr`.",
    usecase: "Simulasi cicilan KPR lintas paket tenor.",
    hint1: "Gunakan `p = pinjaman_kpr[{{idx}}]`.",
    hint2: "Hitung PMT memakai `Decimal` dan `ROUND_HALF_UP`.",
    hint3: "Struktur: p = pinjaman_kpr[{{idx}}]; pmt = int(pmt_dec.quantize(Decimal('1'), rounding=ROUND_HALF_UP))",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m52:${seed}`));
      const idx = Math.floor(rng() * 3);
      return {
        params: { idx },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from decimal import Decimal, ROUND_HALF_UP\np = pinjaman_kpr[${idx}]\npmt = 0`,
        refCode: `from decimal import Decimal, ROUND_HALF_UP
p = pinjaman_kpr[${idx}]
pokok = Decimal(str(p["pokok_pinjaman"]))
r = Decimal(str(p["bunga_tahunan"])) / Decimal("100") / Decimal("12")
n = int(p["tenor_bulan"])
faktor = (Decimal("1") + r) ** n
pmt_dec = pokok * (r * faktor) / (faktor - Decimal("1"))
pmt = int(pmt_dec.quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
        logicDisplay: `pinjaman_kpr[${idx}]`,
      };
    },
  },
};
