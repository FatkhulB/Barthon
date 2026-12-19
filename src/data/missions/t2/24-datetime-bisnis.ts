import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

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
