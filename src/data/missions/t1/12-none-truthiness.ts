import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t1m12Bundle: CompactMissionBundle = {
  def: {
    id: "t1-12-none-truthiness",
    tier: 1,
    moduleCode: "1.2",
    datasetId: "warung-kas",
    title: "None, Truthiness & Safe Fallback",
    subtitle: "Bedakan is None dari nilai falsy 0 atau '' agar diskon nol tidak dianggap hilang.",
    brief:
      "Iterasi `transaksi_warung`. Untuk tiap transaksi, bangun dict `{\"id\": t[\"id\"], \"catatan\": ..., \"diskon_ada\": ...}`: `catatan` menjadi `\"Kosong\"` jika `t[\"catatan\"] is None` (atau kosong setelah `.strip()`), dan `diskon_ada` bernilai `True` hanya jika `t[\"diskon_unit\"] is not None and t[\"diskon_unit\"] > 0`. Simpan ke list `ringkasan_catatan`.",
    starterCode: `ringkasan_catatan = []\n# gunakan 'is None' dan 'is not None'`,
    refCode: `ringkasan_catatan = []
for t in transaksi_warung:
    cat = t["catatan"]
    teks = "Kosong" if cat is None or not str(cat).strip() else str(cat).strip()
    diskon_ada = t["diskon_unit"] is not None and t["diskon_unit"] > 0
    ringkasan_catatan.append({
        "id": t["id"],
        "catatan": teks,
        "diskon_ada": diskon_ada,
    })`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "ringkasan_catatan" },
      expectedOrderMatters: true,
      requiredConstructs: [],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["none_nan", "dirty_text", "extra_rows"],
      targetAttempts: 3,
    },
    targetDatasetVar: "transaksi_warung",
    targetColumns: ["id", "catatan", "diskon_unit"],
    logicDisplay: "teks = 'Kosong' if cat is None else cat.strip()  |  diskon_ada = d is not None and d > 0",
    construct: "is None / is not None",
    hint1: "Jangan memakai `== None` atau `!= None`; gunakan operator identitas `is`.",
    hint2: "Gunakan `cat is None or not str(cat).strip()` untuk catatan, dan cek `is not None` sebelum membandingkan `> 0`.",
    hint3: "Struktur: teks = 'Kosong' if ❬cat❭ is None or not ❬cat.strip()❭ else ❬cat.strip()❭",
    pitfall: "Menulis `if x:` menganggap angka `0` sama dengan `None`, dan menulis `== None` melanggar PEP-8 (E711).",
    usecase: "Membersihkan field opsional dari form checkout tanpa merusak nilai angka 0 yang sah.",
    deepEquation: "x is None  (identitas singleton)   vs   bool(0) == False  (truthiness jebakan)",
    deepConcept: "Di Python, `None` adalah singleton tunggal — selalu periksa dengan `is None` / `is not None`. Nilai `0`, `0.0`, `\"\"`, dan `[]` juga falsy, sehingga pola `val or default` berbahaya saat `0` adalah data valid (misalnya diskon Rp 0).",
    deepBad: "if t['catatan'] == None: ...  # PEP-8 error\nif t['diskon_unit']: ...  # 0 dianggap missing",
    deepGood: "if t['catatan'] is None: ...\nif t['diskon_unit'] is not None and t['diskon_unit'] > 0: ...",
    skillWeights: {
      corePython: 0.5,
      dataCleaning: 0.35,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.05,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.none_identity", "py.truthiness", "py.safe_fallback"],
    estimatedMinutes: 5,
    tags: ["Tier 1", "None", "PEP-8"],
  },
  dasarNote: "Dasar: identitas `is None` / `is not None` dan perlindungan whitespace.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: membedakan email None vs string pada data HR.",
      title: "Audit Email & Bonus Karyawan (None-Safe)",
      subtitle: "Tangani field email dan bonus_kinerja yang boleh bernilai None dengan aman.",
      brief:
        "Iterasi `karyawan` dan buat lookup `absensi_lembur` berdasarkan `karyawan_id`. Untuk tiap karyawan, susun dict `{nik, email_valid, bonus_aman}` dengan `email_valid = k[\"email\"] is not None and \"@\" in k[\"email\"]`, dan `bonus_aman = 0` bila tidak ada data atau `bonus_kinerja is None`. Simpan ke `audit_hr`.",
      datasetId: "hr-payroll",
      starterCode: `audit_hr = []`,
      refCode: `bonus_map = {a["karyawan_id"]: a["bonus_kinerja"] for a in absensi_lembur}
audit_hr = []
for k in karyawan:
    email = k["email"]
    email_valid = email is not None and "@" in email
    raw_bonus = bonus_map.get(k["id"])
    bonus_aman = 0 if raw_bonus is None else raw_bonus
    audit_hr.append({
        "nik": k["nik"],
        "email_valid": email_valid,
        "bonus_aman": bonus_aman,
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "audit_hr" },
        expectedOrderMatters: true,
        requiredConstructs: [],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["none_nan", "extra_rows"],
        targetAttempts: 3,
      },
      targetDatasetVar: "karyawan",
      targetColumns: ["nik", "email", "id"],
      logicDisplay: "bonus_aman = 0 if raw is None else raw",
      construct: "is None + dict.get()",
      hint1: "Buat peta bonus dari `absensi_lembur` agar bisa lookup dengan `.get()`.",
      hint2: "Gunakan `is not None` sebelum memeriksa `'@' in email` dan `is None` untuk fallback bonus 0.",
      hint3: "Struktur: raw = bonus_map.get(❬id❭); bonus_aman = 0 if raw is None else raw",
      pitfall: "Menjalankan `'@' in email` ketika `email` bernilai `None` langsung memicu `TypeError`.",
      usecase: "Validasi data payroll sebelum pengiriman slip gaji email otomatis.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: fallback catatan dan deteksi promo None-safe pada kafe.",
      title: "Klasifikasi Promo Pesanan Kafe (None vs String)",
      subtitle: "Bedakan pesanan tanpa kode promo (None/kosong) dari kode promo aktif.",
      brief:
        "Iterasi `pesanan_kafe`. Tentukan `promo_bersih`: `\"TANPA_PROMO\"` jika `kode_promo is None` atau kosong setelah `.strip()`, selain itu huruf besar setelah `.strip()`. Hitung `punya_diskon = diskon_unit is not None and diskon_unit > 0`. Simpan ke `status_promo` berisi `{kode, promo_bersih, punya_diskon}`.",
      datasetId: "kafe-pos",
      starterCode: `status_promo = []`,
      refCode: `status_promo = []
for o in pesanan_kafe:
    kp = o["kode_promo"]
    promo_bersih = "TANPA_PROMO" if kp is None or not str(kp).strip() else str(kp).strip().upper()
    du = o["diskon_unit"]
    punya_diskon = du is not None and du > 0
    status_promo.append({
        "kode": o["kode_pesanan"],
        "promo_bersih": promo_bersih,
        "punya_diskon": punya_diskon,
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "status_promo" },
        expectedOrderMatters: true,
        requiredConstructs: [],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["none_nan", "dirty_text", "extra_rows"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["kode_pesanan", "kode_promo", "diskon_unit"],
      logicDisplay: "promo = 'TANPA_PROMO' if kp is None or empty else kp.strip().upper()",
      construct: "is None + .strip().upper()",
      hint1: "Tangani tiga kemungkinan pada `kode_promo`: `None`, spasi kosong, atau teks kotor berhuruf kecil.",
      hint2: "Gunakan `kp is None or not str(kp).strip()`, lalu `.strip().upper()` untuk yang valid.",
      hint3: "Struktur: promo_bersih = 'TANPA_PROMO' if ❬kp❭ is None or not ❬strip❭ else ❬strip().upper()❭",
      pitfall: "Tanpa `.upper()` dan `.strip()`, hidden seed `dirty_text` akan gagal.",
      usecase: "Normalisasi kode voucher dari aplikasi kasir dan form web.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: membersihkan invoice piutang dengan tanggal_bayar None.",
      title: "Status Pelunasan Invoice (Null-Safe Filter)",
      subtitle: "Pisahkan nominal terbayar vs outstanding dengan menjaga None dan nominal null.",
      brief:
        "Iterasi `invoice_piutang`. Hitung `total_lunas` (jumlah `nominal` dengan `tanggal_bayar is not None` dan `nominal is not None`) dan `total_outstanding` (jumlah `nominal` dengan `tanggal_bayar is None` dan `nominal is not None`) serta `jumlah_nominal_kosong` (`nominal is None`). Simpan ke dict `ringkasan_piutang`.",
      datasetId: "kpr-finance",
      starterCode: `ringkasan_piutang = {}`,
      refCode: `total_lunas = 0
total_outstanding = 0
jumlah_nominal_kosong = 0
for inv in invoice_piutang:
    nom = inv["nominal"]
    if nom is None:
        jumlah_nominal_kosong += 1
    elif inv["tanggal_bayar"] is not None:
        total_lunas += nom
    else:
        total_outstanding += nom
ringkasan_piutang = {
    "total_lunas": total_lunas,
    "total_outstanding": total_outstanding,
    "jumlah_nominal_kosong": jumlah_nominal_kosong,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "ringkasan_piutang" },
        expectedOrderMatters: true,
        requiredConstructs: [],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["none_nan", "extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "invoice_piutang",
      targetColumns: ["nominal", "tanggal_bayar"],
      logicDisplay: "if nom is None: count++ elif paid is not None: lunas += nom else: out += nom",
      construct: "is None guard ganda",
      hint1: "Periksa `nominal is None` sebelum melakukan penjumlahan agar kebal terhadap hidden seed `none_nan`.",
      hint2: "Gunakan `if nom is None:` diikuti `elif inv['tanggal_bayar'] is not None:` lalu `else:`.",
      hint3: "Struktur: if ❬nom❭ is None: ... elif ❬tgl_bayar❭ is not None: ❬lunas += nom❭ else: ❬out += nom❭",
      pitfall: "Seed `none_nan` bisa menyisipkan `None` pada `nominal`; menjumlahkan `None` memicu `TypeError`.",
      usecase: "Dashboard aging piutang yang tahan terhadap data invoice belum lengkap.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) dengan label fallback '{{fallback}}'.",
    title: "None-Safe Fallback '{{fallback}}' (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Iterasi `transaksi_warung`; ganti `catatan` yang `None`/kosong dengan `\"{{fallback}}\"` dan tentukan `diskon_ada`. Simpan ke `ringkasan_catatan`.",
    construct: "is None / is not None",
    targetDatasetVar: "transaksi_warung",
    targetColumns: ["id", "catatan", "diskon_unit"],
    pitfall: "Gunakan label fallback '{{fallback}}' sesuai brief dinamis ini.",
    usecase: "Sanitasi otomatis teks kosong sebelum ekspor laporan.",
    hint1: "Gunakan `is None` alih-alih `== None`.",
    hint2: "Strip catatan yang ada, dan pakai `'{{fallback}}'` jika None atau kosong.",
    hint3: "Struktur: teks = '{{fallback}}' if ❬cat❭ is None or not ❬cat.strip()❭ else ❬cat.strip()❭",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m12:${seed}`));
      const labels = ["Kosong", "N/A", "Tanpa Catatan"] as const;
      const fallback = labels[Math.floor(rng() * labels.length)];
      return {
        params: { fallback },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `ringkasan_catatan = []`,
        refCode: `ringkasan_catatan = []
for t in transaksi_warung:
    cat = t["catatan"]
    teks = ${JSON.stringify(fallback)} if cat is None or not str(cat).strip() else str(cat).strip()
    diskon_ada = t["diskon_unit"] is not None and t["diskon_unit"] > 0
    ringkasan_catatan.append({
        "id": t["id"],
        "catatan": teks,
        "diskon_ada": diskon_ada,
    })`,
        logicDisplay: `teks = '${fallback}' if cat is None else cat.strip()`,
      };
    },
  },
};
