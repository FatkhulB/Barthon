import type { CareerLabSpec } from "@/data/types";

export const CAREER_COPY: Record<string, string> = {};

function ch(
  id: string,
  title: string,
  brief: string,
  datasetId: string,
  starterCode: string,
  referenceCode: string,
  targetName: string,
  kind: "variable" | "dataframe" = "variable",
  requiredConstructs: CareerLabSpec["challenges"][number]["gradingSpec"]["requiredConstructs"] = [],
) {
  CAREER_COPY[`career.${id}.t`] = title;
  CAREER_COPY[`career.${id}.b`] = brief;
  return {
    id,
    titleId: `career.${id}.t`,
    briefId: `career.${id}.b`,
    datasetId,
    starterCode,
    gradingSpec: {
      referenceCode,
      checkTarget: { kind, name: targetName } as const,
      expectedOrderMatters: true,
      requiredConstructs,
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"] as ("shuffle_order")[],
      targetAttempts: 3,
    },
  };
}

function track(
  slug: string,
  title: string,
  subtitle: string,
  targetRole: string,
  labHref: string,
  missionSlugs: string[],
  challenges: CareerLabSpec["challenges"],
): CareerLabSpec {
  CAREER_COPY[`career.track.${slug}.t`] = title;
  CAREER_COPY[`career.track.${slug}.s`] = subtitle;
  return {
    slug,
    titleId: `career.track.${slug}.t`,
    subtitleId: `career.track.${slug}.s`,
    targetRole,
    labHref,
    missionSlugs,
    challenges,
  };
}

export const CAREER_LABS: CareerLabSpec[] = [
  track(
    "finance-accounting",
    "Finance & Accounting",
    "Rekonsiliasi bank, aging piutang, dan perhitungan KPR presisi tinggi.",
    "Financial Analyst / Accountant",
    "/labs/engine",
    ["t1-11-float-decimal-ppn", "t2-27-boss-rekonsiliasi-marketplace", "t5-52-finansial-eksak-decimal"],
    [
      ch("fin-1", "Total Tagihan Bersih Marketplace", "Hitung total `nilai_tagihan - biaya_admin` seluruh `order_marketplace` ke `total_bersih`.", "marketplace-bank", `total_bersih = 0`, `total_bersih = sum(o["nilai_tagihan"] - o["biaya_admin"] for o in order_marketplace)`, "total_bersih"),
      ch("fin-2", "Piutang Belum Lunas", "Hitung total `nominal` invoice dengan `tanggal_bayar is None` ke `piutang_aktif`.", "kpr-finance", `piutang_aktif = 0`, `piutang_aktif = sum(i["nominal"] for i in invoice_piutang if i["tanggal_bayar"] is None)`, "piutang_aktif"),
      ch("fin-3", "Total Pokok Portofolio KPR", "Hitung total `pokok_pinjaman` memakai `Decimal` → `int` ke `total_pokok`.", "kpr-finance", `from decimal import Decimal\ntotal_pokok = 0`, `from decimal import Decimal\ntotal_pokok = int(sum(Decimal(str(p["pokok_pinjaman"])) for p in pinjaman_kpr))`, "total_pokok", "variable", ["import:decimal", "call:Decimal"]),
    ],
  ),
  track(
    "data-business-analyst",
    "Data & Business Analyst",
    "Agregasi pandas, ranking cabang, dan reshaping event JSON.",
    "Data / Business Analyst",
    "/labs/analytics",
    ["t3-33-groupby-named-agg", "t3-34-merge-anti-fanout", "t3-36-boss-dashboard-nasional"],
    [
      ch("da-1", "Omzet per Kategori", "Kelompokkan `df_penjualan_cabang` per `kategori` menjadi `total_omzet` (`sum`), urut `kategori` naik ke `df_hasil`.", "branch-sales", `import pandas as pd\ndf_hasil = None`, `import pandas as pd\ndf_hasil = df_penjualan_cabang.groupby("kategori", as_index=False).agg(total_omzet=("omzet", "sum")).sort_values("kategori").reset_index(drop=True)`, "df_hasil", "dataframe", ["import:pandas", "call:groupby"]),
      ch("da-2", "Top-2 Cabang Omzet Tertinggi", "Agregasi `total_omzet` per `cabang_id`, urut turun lalu `.iloc[:2]` ke `df_hasil`.", "branch-sales", `import pandas as pd\ndf_hasil = None`, `import pandas as pd\ndf_hasil = df_penjualan_cabang.groupby("cabang_id", as_index=False).agg(total_omzet=("omzet", "sum")).sort_values(["total_omzet", "cabang_id"], ascending=[False, True]).iloc[:2].reset_index(drop=True)`, "df_hasil", "dataframe", ["import:pandas", "call:groupby"]),
      ch("da-3", "Event Checkout Count", "Hitung jumlah event `checkout` di `event_aplikasi` ke `jml_checkout`.", "json-events", `jml_checkout = 0`, `jml_checkout = sum(1 for e in event_aplikasi if e["event_name"] == "checkout")`, "jml_checkout"),
    ],
  ),
  track(
    "hr-people-ops",
    "HR & People Ops",
    "Payroll bulanan, total lembur, dan struktur organisasi.",
    "People Operations / HR Analyst",
    "/labs/etl",
    ["t1-14-dict-lookup-frekuensi", "t2-24-datetime-bisnis", "t4-45-rekursi-hirarki-cycle"],
    [
      ch("hr-1", "Total Gaji & Tunjangan", "Hitung total `gaji_pokok + tunjangan` semua `karyawan` ke `total_payroll`.", "hr-payroll", `total_payroll = 0`, `total_payroll = sum(k["gaji_pokok"] + k["tunjangan"] for k in karyawan)`, "total_payroll"),
      ch("hr-2", "Total Biaya Lembur", "Hitung total `jam_lembur * tarif_jam` dari `absensi_lembur` ke `total_lembur`.", "hr-payroll", `total_lembur = 0`, `total_lembur = sum(a["jam_lembur"] * a["tarif_jam"] for a in absensi_lembur)`, "total_lembur"),
      ch("hr-3", "Daftar NIK Beremail Valid", "Ambil list terurut `nik` karyawan yang `email is not None` ke `nik_valid`.", "hr-payroll", `nik_valid = []`, `nik_valid = sorted(k["nik"] for k in karyawan if k["email"] is not None)`, "nik_valid", "variable", ["call:sorted"]),
    ],
  ),
  track(
    "sales-supply-umkm",
    "Sales, Supply Chain & UMKM Ops",
    "HPP & margin SKU, reorder point stok, dan rekap omzet harian.",
    "Operations / Supply Chain Lead",
    "/labs/etl",
    ["t0-05-loop-rekap-warung", "t1-17-boss-kas-kecil-kafe", "t4-46-boss-etl-pos-multicabang"],
    [
      ch("ops-1", "Daftar Barang Perlu Restock", "Ambil list terurut `kode_barang` dengan `stok_aktual < stok_minimum` ke `restock`.", "gudang-stok", `restock = []`, `restock = sorted(b["kode_barang"] for b in barang_gudang if b["stok_aktual"] < b["stok_minimum"])`, "restock", "variable", ["call:sorted"]),
      ch("ops-2", "Total Omzet Kas Warung", "Hitung total `omzet_tunai + omzet_qris` di `kas_harian` ke `total_omzet`.", "warung-kas", `total_omzet = 0`, `total_omzet = sum(k["omzet_tunai"] + k["omzet_qris"] for k in kas_harian)`, "total_omzet"),
      ch("ops-3", "Nilai Aset Stok Aktif", "Hitung total `stok * harga_beli` dari `sku_retail` yang tidak `status_arsip` ke `nilai_aset`.", "toko-retail", `nilai_aset = 0`, `nilai_aset = sum(s["stok"] * s["harga_beli"] for s in sku_retail if not s["status_arsip"])`, "nilai_aset"),
    ],
  ),
];
