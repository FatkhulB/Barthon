import type { CapstoneSpec } from "@/data/types";

export const CAPSTONE_COPY: Record<string, string> = {};

function makeCap(
  id: string,
  slug: string,
  title: string,
  subtitle: string,
  brief: string,
  datasetId: string,
  tasks: Array<{
    id: string;
    title: string;
    brief: string;
    starterCode: string;
    referenceCode: string;
    targetName: string;
    kind?: "variable" | "dataframe";
    requiredConstructs?: CapstoneSpec["tasks"][number]["gradingSpec"]["requiredConstructs"];
  }>,
): CapstoneSpec {
  CAPSTONE_COPY[`cap.${id}.t`] = title;
  CAPSTONE_COPY[`cap.${id}.s`] = subtitle;
  CAPSTONE_COPY[`cap.${id}.b`] = brief;
  return {
    id,
    slug,
    titleId: `cap.${id}.t`,
    subtitleId: `cap.${id}.s`,
    briefId: `cap.${id}.b`,
    datasetId,
    tasks: tasks.map((t) => {
      CAPSTONE_COPY[`cap.${id}.${t.id}.t`] = t.title;
      CAPSTONE_COPY[`cap.${id}.${t.id}.b`] = t.brief;
      return {
        id: t.id,
        titleId: `cap.${id}.${t.id}.t`,
        briefId: `cap.${id}.${t.id}.b`,
        starterCode: t.starterCode,
        gradingSpec: {
          referenceCode: t.referenceCode,
          checkTarget: { kind: t.kind ?? "variable", name: t.targetName },
          expectedOrderMatters: true,
          requiredConstructs: t.requiredConstructs ?? [],
          forbiddenConstructs: [],
          hiddenSeeds: ["shuffle_order"],
          targetAttempts: 4,
        },
      };
    }),
  };
}

export const CAPSTONES: CapstoneSpec[] = [
  makeCap(
    "cap-warung-finance",
    "rekap-keuangan-warung",
    "Proyek 1: Automasi Laporan Keuangan Warung",
    "Dari kas harian mentah menjadi laporan omzet, PPN Decimal, dan ekspor .py/.ipynb.",
    "Susun 2 modul analisis warung menggunakan akumulator loop dan presisi Decimal.",
    "warung-kas",
    [
      {
        id: "t1",
        title: "Total Omzet & Laba Bersih",
        brief: "Hitung `rekap = {'omzet': ..., 'biaya': ..., 'laba': ...}` dari seluruh `kas_harian`.",
        starterCode: "rekap = {}",
        referenceCode: `omzet = sum(k["omzet_tunai"] + k["omzet_qris"] for k in kas_harian)\nbiaya = sum(k["biaya_ops"] for k in kas_harian)\nrekap = {"omzet": omzet, "biaya": biaya, "laba": omzet - biaya}`,
        targetName: "rekap",
      },
      {
        id: "t2",
        title: "PPN 11% Eksak",
        brief: "Hitung `ppn_11` (int) sebesar 11% dari total omzet `kas_harian` memakai `Decimal` dan `ROUND_HALF_UP`.",
        starterCode: "from decimal import Decimal, ROUND_HALF_UP\nppn_11 = 0",
        referenceCode: `from decimal import Decimal, ROUND_HALF_UP\nomzet = sum(Decimal(str(k["omzet_tunai"] + k["omzet_qris"])) for k in kas_harian)\nppn_11 = int((omzet * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
        targetName: "ppn_11",
        requiredConstructs: ["import:decimal", "call:Decimal"],
      },
    ],
  ),
  makeCap(
    "cap-marketplace-rekon",
    "rekonsiliasi-marketplace-bank",
    "Proyek 2: Rekonsiliasi Marketplace vs Bank",
    "Pre-agregasi mutasi bank anti fan-out dan audit mutasi asing.",
    "Bangun skrip rekonsiliasi siap ekspor ke notebook Jupyter untuk tim Finance.",
    "marketplace-bank",
    [
      {
        id: "t1",
        title: "Pre-Agregasi Mutasi Bank",
        brief: "Jumlahkan `nominal_cair` per `kode_referensi` bersih (`.strip().upper()`) ke `bank_agg`.",
        starterCode: "bank_agg = {}",
        referenceCode: `bank_agg = {}\nfor m in mutasi_bank:\n    ref = m["kode_referensi"].strip().upper()\n    bank_agg[ref] = bank_agg.get(ref, 0) + m["nominal_cair"]`,
        targetName: "bank_agg",
        requiredConstructs: ["call:get"],
      },
      {
        id: "t2",
        title: "Daftar Mutasi Asing & Belum Cair",
        brief: "Simpan `audit = {'belum_cair': sorted(...), 'asing': sorted(...)}` dari himpunan kode order vs bank.",
        starterCode: "audit = {}",
        referenceCode: `s_ord = {o["kode_order"].strip().upper() for o in order_marketplace}\ns_bnk = {m["kode_referensi"].strip().upper() for m in mutasi_bank}\naudit = {"belum_cair": sorted(s_ord - s_bnk), "asing": sorted(s_bnk - s_ord)}`,
        targetName: "audit",
        requiredConstructs: ["call:sorted"],
      },
    ],
  ),
  makeCap(
    "cap-branch-analytics",
    "dashboard-penjualan-nasional",
    "Proyek 3: Dashboard Penjualan Multi-Cabang (pandas)",
    "Star-schema merge bervalidasi dan analisis Pareto kategori.",
    "Integrasikan fakta penjualan dengan dimensi cabang untuk menghasilkan tabel eksekutif.",
    "branch-sales",
    [
      {
        id: "t1",
        title: "Agregasi Cabang Anti Fan-Out",
        brief: "Pre-agregasi `omzet` per `cabang_id`, merge left `one_to_one` ke `df_cabang`, tampilkan `[\"kode_cabang\", \"total_omzet\"]` urut `kode_cabang` ke `df_cabang_kpi`.",
        starterCode: "import pandas as pd\ndf_cabang_kpi = None",
        referenceCode: `import pandas as pd\nagg = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_omzet=("omzet", "sum"))\nm = df_cabang.merge(agg, left_on="id", right_on="cabang_id", how="left", validate="one_to_one")\nm["total_omzet"] = m["total_omzet"].fillna(0)\ndf_cabang_kpi = m[["kode_cabang", "total_omzet"]].sort_values("kode_cabang").reset_index(drop=True)`,
        targetName: "df_cabang_kpi",
        kind: "dataframe",
        requiredConstructs: ["import:pandas", "call:groupby", "call:merge"],
      },
      {
        id: "t2",
        title: "Pareto Kategori",
        brief: "Kelompokkan `omzet` per `kategori`, urut turun (`kategori` naik tie-break), tambahkan `kumulatif`, simpan ke `df_pareto`.",
        starterCode: "import pandas as pd\ndf_pareto = None",
        referenceCode: `import pandas as pd\np = df_penjualan_cabang.groupby("kategori", as_index=False).agg(total_omzet=("omzet", "sum")).sort_values(["total_omzet", "kategori"], ascending=[False, True]).reset_index(drop=True)\np["kumulatif"] = p["total_omzet"].cumsum()\ndf_pareto = p`,
        targetName: "df_pareto",
        kind: "dataframe",
        requiredConstructs: ["import:pandas", "call:groupby", "call:cumsum"],
      },
    ],
  ),
  makeCap(
    "cap-feasibility-model",
    "model-kelayakan-investasi",
    "Proyek 4: Model Kelayakan Bisnis & Sensitivitas 2D",
    "Gabungan Decimal NPV dan NumPy 3×3 siap ekspor Jupyter Notebook.",
    "Evaluasi kelayakan proyek ekspansi cabang dengan uji stres suku bunga × pendapatan.",
    "kpr-finance",
    [
      {
        id: "t1",
        title: "NPV Eksak (Decimal)",
        brief: "Hitung `npv_eksak` (int, `ROUND_HALF_UP`) untuk `cashflows = [-100_000_000, 40_000_000, 50_000_000, 60_000_000]` dan diskon `0.10`.",
        starterCode: "from decimal import Decimal, ROUND_HALF_UP\nnpv_eksak = 0",
        referenceCode: `from decimal import Decimal, ROUND_HALF_UP\ncf = [-100_000_000, 40_000_000, 50_000_000, 60_000_000]\nr = Decimal("0.10")\nnpv_eksak = int(sum(Decimal(str(v)) / ((Decimal("1") + r) ** t) for t, v in enumerate(cf)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))`,
        targetName: "npv_eksak",
        requiredConstructs: ["import:decimal", "call:Decimal"],
      },
      {
        id: "t2",
        title: "Matriks Sensitivitas 2D (NumPy)",
        brief: "Bangun `matriks` (`list[list[int]]`) NPV 3×3 untuk `rates = [0.08, 0.10, 0.12]` dan `scales = [0.9, 1.0, 1.1]`.",
        starterCode: "import numpy as np\nmatriks = []",
        referenceCode: `import numpy as np\ncf = [-100_000_000, 40_000_000, 50_000_000, 60_000_000]\nrates = np.array([0.08, 0.10, 0.12])[:, None]\nscales = np.array([0.9, 1.0, 1.1])[None, :]\nmat = np.full((3, 3), float(cf[0]))\nfor t in range(1, len(cf)):\n    mat = mat + (cf[t] * scales) / ((1 + rates) ** t)\nmatriks = np.round(mat, 0).astype(int).tolist()`,
        targetName: "matriks",
        requiredConstructs: ["import:numpy"],
      },
    ],
  ),
];
