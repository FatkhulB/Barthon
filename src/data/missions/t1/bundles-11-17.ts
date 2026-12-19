import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t1m11Bundle: CompactMissionBundle = {
  def: {
    id: "t1-11-float-decimal-ppn",
    tier: 1,
    moduleCode: "1.1",
    datasetId: "warung-kas",
    title: "Float Trap, Decimal & PPN 11%",
    subtitle: "Hindari galat biner 0.1 + 0.2 dan hitung PPN 11% eksak memakai Decimal + ROUND_HALF_UP.",
    brief:
      "Gunakan `Decimal` dan `ROUND_HALF_UP` dari modul `decimal`. Ambil `p = produk_warung[0]`, konversi `p[\"harga\"]` ke `Decimal(str(...))`, hitung `ppn` 11% dibulatkan ke Rupiah bulat terdekat (`quantize(Decimal(\"1\"), rounding=ROUND_HALF_UP)`), serta verifikasi `Decimal(\"0.1\") + Decimal(\"0.2\") == Decimal(\"0.3\")`. Simpan ke dict `hasil_ppn` dengan kunci `cek_akurat`, `dpp`, `ppn`, dan `total` (semua nilai angka bertipe `int`).",
    starterCode: `from decimal import Decimal, ROUND_HALF_UP\np = produk_warung[0]\nhasil_ppn = {}`,
    refCode: `from decimal import Decimal, ROUND_HALF_UP
p = produk_warung[0]
cek_akurat = (Decimal("0.1") + Decimal("0.2")) == Decimal("0.3")
dpp = Decimal(str(p["harga"]))
ppn = (dpp * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
hasil_ppn = {
    "cek_akurat": cek_akurat,
    "dpp": int(dpp),
    "ppn": int(ppn),
    "total": int(dpp + ppn),
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "hasil_ppn" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:decimal", "call:Decimal"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    logicDisplay: "ppn = round_half_up(Decimal(str(harga)) * Decimal('0.11'))",
    construct: "Decimal + ROUND_HALF_UP",
    hint1: "Jangan gunakan float mentah untuk perhitungan pajak Rupiah; gunakan modul standar `decimal`.",
    hint2: "Buat objek `Decimal` dari string (`Decimal('0.11')`), lalu gunakan `.quantize(Decimal('1'), rounding=ROUND_HALF_UP)`.",
    hint3: "Struktur: dpp = Decimal(str(❬harga❭)); ppn = (dpp * Decimal(❬tarif❭)).quantize(Decimal('1'), rounding=ROUND_HALF_UP)",
    pitfall: "Mengirim float ke `Decimal(0.11)` justru menyimpan galat biner; selalu kirim string `Decimal('0.11')`.",
    usecase: "Faktur pajak PPN 11%, pembulatan kasir, dan jurnal akuntansi Rupiah tanpa selisih 1 perak.",
    deepEquation: "0.1₂ + 0.2₂ ≈ 0.30000000000000004  ≠  Decimal('0.1') + Decimal('0.2') = 0.3",
    deepConcept: "Tipe `float` memakai representasi biner IEEE-754 yang tidak bisa menyimpan pecahan desimal seperti 0.1 atau 0.11 secara persis. Untuk keuangan dan pajak, `decimal.Decimal` menyimpan angka berbasis basis-10 sehingga pembulatan `ROUND_HALF_UP` selalu eksak.",
    deepBad: "ppn = round(p['harga'] * 0.11)  # banker's rounding + float biner",
    deepGood: "ppn = (Decimal(str(p['harga'])) * Decimal('0.11')).quantize(Decimal('1'), rounding=ROUND_HALF_UP)",
    skillWeights: {
      corePython: 0.55,
      dataCleaning: 0.15,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.15,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.decimal_exact", "py.float_trap", "py.rounding_half_up"],
    estimatedMinutes: 6,
    tags: ["Tier 1", "Decimal", "PPN 11%"],
  },
  dasarNote: "Dasar: menghitung PPN 11% eksak dan membuktikan presisi Decimal.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menghitung total PPN seluruh pesanan lunas kafe.",
      title: "Total PPN 11% Pesanan Kafe Lunas",
      subtitle: "Akumulasi DPP seluruh pesanan Lunas memakai Decimal dan hitung PPN akhir.",
      brief:
        "Iterasi `pesanan_kafe`, akumulasi `dpp_total` dalam `Decimal` untuk pesanan berstatus `\"Lunas\"` (`qty * (harga_satuan - diskon_unit)`). Hitung `ppn_total` 11% dibulatkan `ROUND_HALF_UP` ke Rupiah bulat. Simpan ke `pajak_kafe` dengan kunci `dpp_total`, `ppn_total`, dan `grand_total` bertipe `int`.",
      datasetId: "kafe-pos",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\npajak_kafe = {}`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
dpp_total = Decimal("0")
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        netto = Decimal(str(o["qty"])) * (Decimal(str(o["harga_satuan"])) - Decimal(str(o["diskon_unit"])))
        dpp_total += netto
ppn_total = (dpp_total * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
pajak_kafe = {
    "dpp_total": int(dpp_total),
    "ppn_total": int(ppn_total),
    "grand_total": int(dpp_total + ppn_total),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "pajak_kafe" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["qty", "harga_satuan", "diskon_unit", "status"],
      logicDisplay: "dpp = Σ netto_lunas (Decimal)  |  ppn = round_half_up(dpp * 0.11)",
      construct: "Decimal + loop akumulasi",
      hint1: "Saring hanya pesanan Lunas, lalu akumulasikan dengan `Decimal('0')`.",
      hint2: "Gunakan `Decimal(str(...))` pada tiap komponen harga sebelum mengalikan dengan `Decimal('0.11')`.",
      hint3: "Struktur: dpp = Decimal('0'); for ❬o❭ in ❬pesanan_kafe❭: if ❬lunas❭: dpp += ❬netto Decimal❭",
      pitfall: "Menjumlahkan float lalu baru membungkus `Decimal` di akhir tetap mewarisi galat biner.",
      usecase: "Rekap SPT Masa PPN bulanan kafe dari data kasir POS.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: menghitung PPN per faktur dengan diskon persen desimal.",
      title: "Faktur Retail dengan Diskon Persen & PPN Eksak",
      subtitle: "Hitung nilai diskon persen, DPP, dan PPN 11% eksak per faktur retail.",
      brief:
        "Buat lookup harga jual dari `sku_retail` berdasarkan `id`. Untuk tiap faktur di `faktur_retail`, hitung bruto (`qty * harga_jual`), potongan dari `diskon_pct` (dalam persen), `dpp = bruto - potongan`, dan `ppn = 11% * dpp` memakai `Decimal` + `ROUND_HALF_UP`. Simpan list `rekap_faktur` berisi dict `{no_faktur, dpp, ppn, total}` yang diurutkan menurut `no_faktur`.",
      datasetId: "toko-retail",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\nrekap_faktur = []`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
harga_by_id = {s["id"]: Decimal(str(s["harga_jual"])) for s in sku_retail}
rekap_faktur = []
for f in sorted(faktur_retail, key=lambda x: x["no_faktur"]):
    bruto = Decimal(str(f["qty"])) * harga_by_id[f["sku_id"]]
    potongan = (bruto * Decimal(str(f["diskon_pct"])) / Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    dpp = bruto - potongan
    ppn = (dpp * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    rekap_faktur.append({
        "no_faktur": f["no_faktur"],
        "dpp": int(dpp),
        "ppn": int(ppn),
        "total": int(dpp + ppn),
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "rekap_faktur" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["no_faktur", "sku_id", "qty", "diskon_pct"],
      logicDisplay: "dpp = bruto - round_half_up(bruto * diskon / 100)  |  ppn = round_half_up(dpp * 0.11)",
      construct: "Decimal + lookup dict + sorted",
      hint1: "Bangun peta `id -> harga_jual` terlebih dahulu agar tidak melakukan nested loop.",
      hint2: "Urutkan `faktur_retail` berdasarkan `no_faktur`, bulatkan potongan dan PPN memakai `ROUND_HALF_UP`.",
      hint3: "Struktur: harga_map = {❬id❭: Decimal(str(❬harga❭)) for ...}; for f in sorted(...): ❬hitung dpp & ppn Decimal❭",
      pitfall: "Tanpa `sorted(..., key=lambda x: x['no_faktur'])`, hasil gagal pada seed `shuffle_order`.",
      usecase: "Pembuatan e-Faktur pajak otomatis dengan diskon bertingkat per invoice.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: membandingkan selisih rounding float vs Decimal pada gaji/tunjangan.",
      title: "Audit Selisih Pajak PPh 5% & Rounding Eksak",
      subtitle: "Hitung tarif 5% penghasilan bruto karyawan dengan pembulatan akuntansi dua tahap.",
      brief:
        "Untuk setiap karyawan di `karyawan`, hitung `bruto = Decimal(gaji_pokok) + Decimal(tunjangan)`, potong biaya jabatan 5% (`maks 500000`), lalu hitung pajak 5% dari `netto` dibulatkan `ROUND_HALF_UP`. Simpan ke `total_pajak_hr` berupa dict `total_bruto`, `total_biaya_jabatan`, dan `total_pajak` bertipe `int`.",
      datasetId: "hr-payroll",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\ntotal_pajak_hr = {}`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
total_bruto = Decimal("0")
total_biaya = Decimal("0")
total_pajak = Decimal("0")
batas = Decimal("500000")
for k in karyawan:
    bruto = Decimal(str(k["gaji_pokok"])) + Decimal(str(k["tunjangan"]))
    biaya = (bruto * Decimal("0.05")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    if biaya > batas:
        biaya = batas
    netto = bruto - biaya
    pajak = (netto * Decimal("0.05")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    total_bruto += bruto
    total_biaya += biaya
    total_pajak += pajak
total_pajak_hr = {
    "total_bruto": int(total_bruto),
    "total_biaya_jabatan": int(total_biaya),
    "total_pajak": int(total_pajak),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "total_pajak_hr" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "karyawan",
      targetColumns: ["gaji_pokok", "tunjangan"],
      logicDisplay: "biaya = min(500rb, round(bruto * 0.05))  |  pajak = round((bruto - biaya) * 0.05)",
      construct: "Decimal + cap batas + akumulasi",
      hint1: "Terapkan batas atas 500.000 pada biaya jabatan sebelum menghitung netto.",
      hint2: "Gunakan `Decimal('0.05')` dan `ROUND_HALF_UP` di tiap tahap agar sesuai aturan pembulatan payroll.",
      hint3: "Struktur: for k in karyawan: ❬bruto❭; biaya = min(❬biaya_raw❭, Decimal('500000')); pajak = ❬...❭",
      pitfall: "Mengalikan langsung dengan `0.05` (float) bisa menggeser nilai pembulatan .5 di Rupiah.",
      usecase: "Audit payroll bulanan dan rekonsiliasi potongan pajak karyawan.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) dengan tarif PPN {{tarifPct}}%.",
    title: "Decimal & PPN {{tarifPct}}% (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Ambil `p = produk_warung[0]` dan hitung pajak {{tarifPct}}% memakai `Decimal` + `ROUND_HALF_UP`. Simpan dict `hasil_ppn` (`cek_akurat`, `dpp`, `ppn`, `total`).",
    construct: "Decimal + ROUND_HALF_UP",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Gunakan tarif {{tarifPct}}% (`Decimal('{{tarifDec}}')`), bukan 11% dari misi dasar.",
    usecase: "Simulasi perubahan tarif PPN pada katalog produk UMKM.",
    hint1: "Konversi harga dan tarif {{tarifPct}}% ke `Decimal` dari string.",
    hint2: "Bulatkan hasil kali `dpp * Decimal('{{tarifDec}}')` memakai `ROUND_HALF_UP`.",
    hint3: "Struktur: ppn = (Decimal(str(❬harga❭)) * Decimal('{{tarifDec}}')).quantize(Decimal('1'), rounding=ROUND_HALF_UP)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m11:${seed}`));
      const tarifPct = [10, 11, 12][Math.floor(rng() * 3)];
      const tarifDec = `0.${tarifPct}`;
      return {
        params: { tarifPct, tarifDec },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from decimal import Decimal, ROUND_HALF_UP\np = produk_warung[0]\nhasil_ppn = {}`,
        refCode: `from decimal import Decimal, ROUND_HALF_UP
p = produk_warung[0]
cek_akurat = (Decimal("0.1") + Decimal("0.2")) == Decimal("0.3")
dpp = Decimal(str(p["harga"]))
ppn = (dpp * Decimal("${tarifDec}")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
hasil_ppn = {
    "cek_akurat": cek_akurat,
    "dpp": int(dpp),
    "ppn": int(ppn),
    "total": int(dpp + ppn),
}`,
        logicDisplay: `ppn = round_half_up(dpp * Decimal('${tarifDec}'))`,
      };
    },
  },
};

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

export const t1m13Bundle: CompactMissionBundle = {
  def: {
    id: "t1-13-list-indexing-slicing",
    tier: 1,
    moduleCode: "1.3",
    datasetId: "warung-kas",
    title: "List, Indexing, Slicing & Non-Mutating sorted()",
    subtitle: "Urutkan dan iris daftar produk tanpa merusak urutan list asli produk_warung.",
    brief:
      "Tanpa mengubah `produk_warung` (*non-mutating*), urutkan produk berdasarkan `harga` tertinggi ke terendah memakai `sorted()`. Ambil nama 3 produk termahal (`[:3]`) sebagai `termahal_3` dan nama produk termurah (`[-1]`) sebagai `termurah`. Simpan ke dict `rentang`.",
    starterCode: `rentang = {}`,
    refCode: `urut = sorted(produk_warung, key=lambda x: x["harga"], reverse=True)
termahal_3 = [p["nama"] for p in urut[:3]]
termurah = urut[-1]["nama"]
rentang = {
    "termahal_3": termahal_3,
    "termurah": termurah,
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "rentang" },
      expectedOrderMatters: true,
      mustPreserveInputs: true,
      requiredConstructs: ["call:sorted"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["nama", "harga"],
    logicDisplay: "urut = sorted(produk_warung, key=..., reverse=True)  |  urut[:3], urut[-1]",
    construct: "sorted() + slicing [:3] / [-1]",
    hint1: "Jangan gunakan `.sort()` karena itu memutasi `produk_warung` secara *in-place*.",
    hint2: "Pakai `sorted(..., key=lambda x: x['harga'], reverse=True)` lalu iris dengan `[:3]` dan `[-1]`.",
    hint3: "Struktur: urut = sorted(❬produk_warung❭, key=lambda x: x['harga'], reverse=True); termahal_3 = [p['nama'] for p in urut[:3]]",
    pitfall: "Memanggil `produk_warung.sort()` mengubah input asli sehingga gagal gerbang non-mutasi D3.",
    usecase: "Menampilkan top-3 produk premium tanpa merusak urutan tampilan katalog asli.",
    deepEquation: "list[start:stop:step]   |   sorted(xs) → salinan baru (xs tetap utuh)",
    deepConcept: "Di Python, `xs.sort()` mengurutkan *in-place* dan mengembalikan `None`, sedangkan `sorted(xs)` membuat list baru sehingga data sumber tidak rusak. Indexing negatif (`xs[-1]`) selalu mengambil elemen terakhir secara ringkas.",
    deepBad: "produk_warung.sort(...)  # merusak urutan asli pemanggil!",
    deepGood: "urut = sorted(produk_warung, key=lambda x: x['harga'], reverse=True)",
    skillWeights: {
      corePython: 0.65,
      dataCleaning: 0.05,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.1,
      speedShortcuts: 0.15,
      automationEtl: 0.0,
    },
    conceptKeys: ["py.list_slicing", "py.negative_index", "py.sorted_non_mutating"],
    estimatedMinutes: 5,
    tags: ["Tier 1", "List", "Slicing"],
  },
  dasarNote: "Dasar: slicing `[:3]`, indeks negatif `[-1]`, dan `sorted()` non-mutating.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: mengambil transaksi genap & membalik urutan dengan slicing step.",
      title: "Sampling Baris Genap & Urutan Terbalik",
      subtitle: "Gunakan slicing berlangkah [::2] dan [::-1] tanpa memutasi kas_harian.",
      brief:
        "Urutkan `kas_harian` berdasarkan `tanggal` naik memakai `sorted()`. Ambil list tanggal dengan indeks genap (`[::2]`) sebagai `tanggal_genap` dan 2 tanggal paling akhir dalam urutan terbaru-ke-terlama (`[::-1][:2]`) sebagai `dua_terakhir`. Simpan ke `irisan_kas`.",
      starterCode: `irisan_kas = {}`,
      refCode: `urut = sorted(kas_harian, key=lambda x: x["tanggal"])
tanggal_list = [k["tanggal"] for k in urut]
irisan_kas = {
    "tanggal_genap": tanggal_list[::2],
    "dua_terakhir": tanggal_list[::-1][:2],
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "irisan_kas" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "kas_harian",
      targetColumns: ["tanggal"],
      logicDisplay: "list[::2] (step 2)  |  list[::-1][:2] (reverse lalu 2 pertama)",
      construct: "slicing [::2] & [::-1]",
      hint1: "Urutkan berdasarkan `tanggal` dulu agar tahan terhadap `shuffle_order`.",
      hint2: "Gunakan `tanggal_list[::2]` untuk indeks genap dan `tanggal_list[::-1][:2]` untuk 2 terakhir terbalik.",
      hint3: "Struktur: tgl = [k['tanggal'] for k in sorted(❬kas_harian❭, key=...)]; tgl[::2]; tgl[::-1][:2]",
      pitfall: "Memanggil `.reverse()` pada list asli akan merusak urutan data pemanggil.",
      usecase: "Sampling laporan harian dan menampilkan entri terbaru di bagian atas dashboard.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: top-N dan bottom-N margin menu kafe tanpa mutasi.",
      title: "Peringkat Margin Menu Kafe (Top-2 & Bottom-2)",
      subtitle: "Hitung margin tiap menu lalu gunakan sorted() + slicing untuk meranking.",
      brief:
        "Tanpa mengubah `menu_kafe`, urutkan menu berdasarkan margin (`harga_jual - hpp`) secara menurun (tie-break: `kode_menu` naik). Simpan kode menu 2 margin tertinggi ke `top_2` dan 2 terendah (dari paling rendah) ke `bottom_2` di dalam dict `ranking_margin`.",
      datasetId: "kafe-pos",
      starterCode: `ranking_margin = {}`,
      refCode: `urut = sorted(menu_kafe, key=lambda m: (-(m["harga_jual"] - m["hpp"]), m["kode_menu"]))
ranking_margin = {
    "top_2": [m["kode_menu"] for m in urut[:2]],
    "bottom_2": [m["kode_menu"] for m in urut[::-1][:2]],
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "ranking_margin" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "menu_kafe",
      targetColumns: ["kode_menu", "harga_jual", "hpp"],
      logicDisplay: "key = (-(harga_jual - hpp), kode_menu)",
      construct: "sorted() multi-key + slicing",
      hint1: "Gunakan tuple key `(negatif_margin, kode_menu)` untuk mengurutkan margin turun dan kode naik.",
      hint2: "Ambil `urut[:2]` untuk tertinggi dan `urut[::-1][:2]` untuk terendah dari bawah.",
      hint3: "Struktur: urut = sorted(❬menu_kafe❭, key=lambda m: (-(❬margin❭), m['kode_menu']))",
      pitfall: "Tanpa tie-break `kode_menu`, urutan menu bermargin sama bisa berubah saat diacak.",
      usecase: "Evaluasi menu unggulan dan menu yang perlu direvisi harganya.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: slicing rentang tengah gaji karyawan secara non-mutating.",
      title: "Kuartil Tengah Gaji Karyawan",
      subtitle: "Urutkan penghasilan total karyawan dan iris bagian tengah tanpa memutasi input.",
      brief:
        "Tanpa memutasi `karyawan`, urutkan berdasarkan total penghasilan (`gaji_pokok + tunjangan`) naik (tie-break: `nik`). Buang elemen paling rendah dan paling tinggi menggunakan slicing `[1:-1]` lalu simpan list `nik`-nya ke `nik_tengah` dan rata-rata penghasilan tengah (dibulatkan `round`) ke `rata_tengah` dalam dict `statistik_tengah`.",
      datasetId: "hr-payroll",
      starterCode: `statistik_tengah = {}`,
      refCode: `urut = sorted(karyawan, key=lambda k: (k["gaji_pokok"] + k["tunjangan"], k["nik"]))
tengah = urut[1:-1]
rata_tengah = round(sum(k["gaji_pokok"] + k["tunjangan"] for k in tengah) / len(tengah))
statistik_tengah = {
    "nik_tengah": [k["nik"] for k in tengah],
    "rata_tengah": rata_tengah,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "statistik_tengah" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "karyawan",
      targetColumns: ["nik", "gaji_pokok", "tunjangan"],
      logicDisplay: "tengah = sorted(karyawan, ...)[1:-1]  # trimmed mean",
      construct: "trimmed slicing [1:-1]",
      hint1: "Urutkan berdasarkan total penghasilan naik lalu buang ujung kiri dan kanan dengan `[1:-1]`.",
      hint2: "Hitung rata-rata dari list `tengah` dan bulatkan memakai `round()`.",
      hint3: "Struktur: tengah = sorted(❬karyawan❭, key=...)[1:-1]; rata = round(sum(...) / len(tengah))",
      pitfall: "Mengambil `tengah` dari `urut[1:len(urut)]` lupa membuang elemen terakhir (nilai ekstrem atas).",
      usecase: "Menghitung *trimmed mean* kompensasi agar tidak terdistorsi outlier direksi.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) mengambil Top-{{topN}} produk termahal.",
    title: "Top-{{topN}} Produk & Termurah (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tanpa memutasi `produk_warung`, ambil `termahal_n` (nama {{topN}} produk termahal) dan `termurah` (nama produk termurah). Simpan ke dict `rentang`.",
    construct: "sorted() + slicing [:{{topN}}] / [-1]",
    targetDatasetVar: "produk_warung",
    targetColumns: ["nama", "harga"],
    pitfall: "Gunakan `sorted()` non-mutating dan batas irisan {{topN}}.",
    usecase: "Daftar produk termahal dinamis di halaman beranda toko.",
    hint1: "Pakai `sorted()` dengan `reverse=True`.",
    hint2: "Iris sebanyak `{{topN}}` elemen pertama untuk `termahal_n` dan `[-1]` untuk `termurah`.",
    hint3: "Struktur: urut = sorted(❬produk_warung❭, key=..., reverse=True); urut[:{{topN}}]; urut[-1]",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m13:${seed}`));
      const topN = 2 + Math.floor(rng() * 3);
      return {
        params: { topN },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `rentang = {}`,
        refCode: `urut = sorted(produk_warung, key=lambda x: x["harga"], reverse=True)
termahal_n = [p["nama"] for p in urut[:${topN}]]
termurah = urut[-1]["nama"]
rentang = {
    "termahal_n": termahal_n,
    "termurah": termurah,
}`,
        logicDisplay: `urut = sorted(..., reverse=True)  |  urut[:${topN}], urut[-1]`,
      };
    },
  },
};

export const t1m14Bundle: CompactMissionBundle = {
  def: {
    id: "t1-14-dict-lookup-frekuensi",
    tier: 1,
    moduleCode: "1.4",
    datasetId: "warung-kas",
    title: "dict Lookup, .get() & Agregasi Frekuensi",
    subtitle: "Gunakan dict sebagai tabel hash O(1) dan .get(k, 0) untuk menghitung frekuensi & omzet per kategori.",
    brief:
      "Bangun dict `harga_by_id` dari `produk_warung`. Iterasi `transaksi_warung` dan akumulasikan total omzet (`qty * (harga - diskon_unit)`) per `metode_bayar` memakai `.get(metode, 0)`. Simpan ke `omzet_per_metode`.",
    starterCode: `omzet_per_metode = {}`,
    refCode: `harga_by_id = {p["id"]: p["harga"] for p in produk_warung}
omzet_per_metode = {}
for t in transaksi_warung:
    m = t["metode_bayar"]
    nilai = t["qty"] * (harga_by_id[t["produk_id"]] - t["diskon_unit"])
    omzet_per_metode[m] = omzet_per_metode.get(m, 0) + nilai`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "omzet_per_metode" },
      expectedOrderMatters: false,
      requiredConstructs: ["call:get"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "transaksi_warung",
    targetColumns: ["produk_id", "qty", "diskon_unit", "metode_bayar"],
    logicDisplay: "acc[k] = acc.get(k, 0) + nilai  # O(1) per transaksi",
    construct: "dict.get(k, 0) + hash lookup",
    hint1: "Buat dict indeks `produk_id -> harga` terlebih dahulu.",
    hint2: "Gunakan `omzet_per_metode.get(m, 0)` agar kunci baru otomatis mulai dari 0.",
    hint3: "Struktur: harga_map = {...}; for t in transaksi_warung: acc[m] = acc.get(m, 0) + ❬nilai❭",
    pitfall: "Mencari `produk_id` di `produk_warung` dengan loop bersarang membuat kompleksitas jadi O(n×m).",
    usecase: "Rekap omzet per kanal pembayaran (Tunai, QRIS, Transfer) dalam satu kali lintasan.",
    deepEquation: "Lookup dict ≈ O(1)   |   acc[k] = acc.get(k, 0) + v",
    deepConcept: "Dictionary di Python adalah *hash table* dengan waktu akses rata-rata $O(1)$. Method `.get(key, default)` mencegah `KeyError` sekaligus menjaga pola akumulator tetap bersih dan ringkas.",
    deepBad: "for p in produk_warung: if p['id'] == t['produk_id']: ...  # O(n*m)",
    deepGood: "harga_by_id = {p['id']: p['harga'] for p in produk_warung}\nacc[k] = acc.get(k, 0) + v",
    skillWeights: {
      corePython: 0.55,
      dataCleaning: 0.05,
      pandasAnalytics: 0.15,
      architecturePerformance: 0.15,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.dict_get", "py.hash_lookup", "py.frequency_map"],
    estimatedMinutes: 6,
    tags: ["Tier 1", "dict", "Frekuensi"],
  },
  dasarNote: "Dasar: indeks lookup O(1) dan akumulator `dict.get(k, 0)`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menghitung frekuensi transaksi per kasir.",
      title: "Frekuensi Transaksi per Kasir",
      subtitle: "Hitung jumlah nota yang ditangani masing-masing kasir menggunakan dict.get().",
      brief:
        "Iterasi `transaksi_warung` dan hitung jumlah transaksi untuk setiap `kasir` ke dalam dict `nota_per_kasir` memakai `.get(kasir, 0) + 1`.",
      starterCode: `nota_per_kasir = {}`,
      refCode: `nota_per_kasir = {}
for t in transaksi_warung:
    k = t["kasir"]
    nota_per_kasir[k] = nota_per_kasir.get(k, 0) + 1`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "nota_per_kasir" },
        expectedOrderMatters: false,
        requiredConstructs: ["call:get"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "transaksi_warung",
      targetColumns: ["kasir"],
      logicDisplay: "nota[k] = nota.get(k, 0) + 1",
      construct: "dict.get() pencacah",
      hint1: "Iterasi setiap transaksi dan ambil field `kasir`.",
      hint2: "Tambahkan 1 ke nilai lama memakai `nota_per_kasir.get(k, 0) + 1`.",
      hint3: "Struktur: for t in transaksi_warung: acc[❬kasir❭] = acc.get(❬kasir❭, 0) + 1",
      pitfall: "Mengakses `acc[k] += 1` tanpa `.get()` akan langsung memicu `KeyError`.",
      usecase: "Mengukur beban kerja dan produktivitas kasir per shift.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: join dict cabang dan agregasi omzet Lunas kafe.",
      title: "Omzet Lunas per Kota Cabang Kafe",
      subtitle: "Gabungkan cabang_kafe dan pesanan_kafe lewat lookup dict O(1).",
      brief:
        "Bangun dict `kota_by_cabang` dari `cabang_kafe` (`id -> kota`). Iterasi `pesanan_kafe`, ambil pesanan berstatus `\"Lunas\"`, lalu akumulasikan netto `qty * (harga_satuan - diskon_unit)` per `kota` ke `omzet_per_kota`.",
      datasetId: "kafe-pos",
      starterCode: `omzet_per_kota = {}`,
      refCode: `kota_by_cabang = {c["id"]: c["kota"] for c in cabang_kafe}
omzet_per_kota = {}
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        kota = kota_by_cabang[o["cabang_id"]]
        netto = o["qty"] * (o["harga_satuan"] - o["diskon_unit"])
        omzet_per_kota[kota] = omzet_per_kota.get(kota, 0) + netto`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "omzet_per_kota" },
        expectedOrderMatters: false,
        requiredConstructs: ["call:get"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status"],
      logicDisplay: "kota = kota_map[o['cabang_id']]  |  acc[kota] = acc.get(kota, 0) + netto",
      construct: "hash lookup + dict.get()",
      hint1: "Buat peta `id -> kota` dari `cabang_kafe` sebelum loop pesanan.",
      hint2: "Saring status Lunas, cari kotanya lewat lookup dict, lalu akumulasi memakai `.get()`.",
      hint3: "Struktur: kota_map = {...}; for o in pesanan_kafe: if ❬lunas❭: acc[❬kota❭] = acc.get(❬kota❭, 0) + ❬netto❭",
      pitfall: "Jangan lupa menyaring status Batal sebelum mengakumulasikan omzet.",
      usecase: "Laporan kontribusi omzet regional multi-kota.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: agregasi nested per departemen (jumlah & total gaji).",
      title: "Total Biaya Gaji per Nama Departemen",
      subtitle: "Gabungkan departemen dan karyawan untuk menghitung anggaran gaji per divisi.",
      brief:
        "Buat lookup `dept_by_id` dari `departemen` (`id -> nama_dept`). Untuk tiap karyawan, tambahkan total `gaji_pokok + tunjangan` ke `gaji_per_dept[nama_dept]` menggunakan `.get(nama_dept, 0)`.",
      datasetId: "hr-payroll",
      starterCode: `gaji_per_dept = {}`,
      refCode: `dept_by_id = {d["id"]: d["nama_dept"] for d in departemen}
gaji_per_dept = {}
for k in karyawan:
    nama_d = dept_by_id[k["dept_id"]]
    total_k = k["gaji_pokok"] + k["tunjangan"]
    gaji_per_dept[nama_d] = gaji_per_dept.get(nama_d, 0) + total_k`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "gaji_per_dept" },
        expectedOrderMatters: false,
        requiredConstructs: ["call:get"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "karyawan",
      targetColumns: ["dept_id", "gaji_pokok", "tunjangan"],
      logicDisplay: "acc[dept_map[k['dept_id']]] += gaji_pokok + tunjangan",
      construct: "dict join + dict.get()",
      hint1: "Petakan `id` departemen ke `nama_dept`.",
      hint2: "Tambahkan `gaji_pokok + tunjangan` ke `gaji_per_dept.get(nama_d, 0)`.",
      hint3: "Struktur: dept_map = {...}; for k in karyawan: acc[❬dept❭] = acc.get(❬dept❭, 0) + ❬gaji+tunjangan❭",
      pitfall: "Menggunakan `dept_id` angka sebagai kunci, padahal brief meminta `nama_dept`.",
      usecase: "Alokasi anggaran payroll per departemen untuk tim Finance.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) mengelompokkan omzet berdasarkan {{groupKey}}.",
    title: "Agregasi Omzet per {{groupKey}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Bangun dict `harga_by_id` lalu hitung total omzet (`qty * (harga - diskon_unit)`) dikelompokkan per `{{groupKey}}` ke variabel `omzet_per_metode`.",
    construct: "dict.get(k, 0)",
    targetDatasetVar: "transaksi_warung",
    targetColumns: ["produk_id", "qty", "diskon_unit"],
    pitfall: "Kelompokkan berdasarkan kunci `'{{groupKey}}'` sesuai brief dinamis ini.",
    usecase: "Pivot fleksibel satu baris per dimensi bisnis.",
    hint1: "Pakai `harga_by_id` untuk lookup harga produk O(1).",
    hint2: "Gunakan `omzet_per_metode.get(t['{{groupKey}}'], 0)` sebagai akumulator.",
    hint3: "Struktur: k = t['{{groupKey}}']; acc[k] = acc.get(k, 0) + ❬nilai❭",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m14:${seed}`));
      const keys = ["metode_bayar", "kasir", "tanggal"] as const;
      const groupKey = keys[Math.floor(rng() * keys.length)];
      return {
        params: { groupKey },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `omzet_per_metode = {}`,
        refCode: `harga_by_id = {p["id"]: p["harga"] for p in produk_warung}
omzet_per_metode = {}
for t in transaksi_warung:
    k = t[${JSON.stringify(groupKey)}]
    nilai = t["qty"] * (harga_by_id[t["produk_id"]] - t["diskon_unit"])
    omzet_per_metode[k] = omzet_per_metode.get(k, 0) + nilai`,
        logicDisplay: `acc[t['${groupKey}']] = acc.get(t['${groupKey}'], 0) + nilai`,
      };
    },
  },
};

export const t1m15Bundle: CompactMissionBundle = {
  def: {
    id: "t1-15-tuple-unpacking-set",
    tier: 1,
    moduleCode: "1.5",
    datasetId: "marketplace-bank",
    title: "Tuple Unpacking & Operasi Set (| & -)",
    subtitle: "Gunakan set intersection, difference, dan tuple unpacking untuk rekonsiliasi cepat.",
    brief:
      "Ekstrak `set_order` (semua `kode_order` dari `order_marketplace`) dan `set_bank` (semua `kode_referensi` dari `mutasi_bank`). Hitung list terurut (`sorted`) untuk: `cocok` (`set_order & set_bank`), `belum_cair` (`set_order - set_bank`), dan `mutasi_asing` (`set_bank - set_order`). Simpan ke dict `rekonsiliasi_set`.",
    starterCode: `rekonsiliasi_set = {}`,
    refCode: `set_order = {o["kode_order"] for o in order_marketplace}
set_bank = {m["kode_referensi"] for m in mutasi_bank}
rekonsiliasi_set = {
    "cocok": sorted(set_order & set_bank),
    "belum_cair": sorted(set_order - set_bank),
    "mutasi_asing": sorted(set_bank - set_order),
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "rekonsiliasi_set" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:sorted"],
      forbiddenConstructs: [],
      hiddenSeeds: ["duplicate_keys", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "order_marketplace",
    targetColumns: ["kode_order"],
    logicDisplay: "cocok = A & B  |  belum_cair = A - B  |  mutasi_asing = B - A",
    construct: "set & / - / sorted()",
    hint1: "Buat dua `set` unik terlebih dahulu dari `kode_order` dan `kode_referensi`.",
    hint2: "Gunakan operator himpunan `&` (irisan) dan `-` (selisih), lalu bungkus dengan `sorted()`.",
    hint3: "Struktur: cocok = sorted(❬set_order❭ & ❬set_bank❭); belum = sorted(❬set_order❭ - ❬set_bank❭)",
    pitfall: "Membandingkan dua list memakai `if x in list_lain:` di dalam loop membuat performa O(n×m) dan menyisakan duplikat.",
    usecase: "Rekonsiliasi kilat nomor invoice marketplace vs rekening koran bank.",
    deepEquation: "A ∩ B = cocok   |   A \\ B = belum cair   |   B \\ A = mutasi tak dikenal",
    deepConcept: "Tipe `set` menyimpan elemen unik dengan lookup $O(1)$. Operator `|`, `&`, `-` mengekspresikan teori himpunan secara langsung sehingga pencocokan transaksi bebas duplikat dan jauh lebih cepat dari loop list bersarang.",
    deepBad: "cocok = [x for x in list_a if x in list_b]  # O(n^2) & duplikat",
    deepGood: "cocok = sorted(set(list_a) & set(list_b))  # O(n) & unik",
    skillWeights: {
      corePython: 0.55,
      dataCleaning: 0.15,
      pandasAnalytics: 0.05,
      architecturePerformance: 0.15,
      speedShortcuts: 0.1,
      automationEtl: 0.0,
    },
    conceptKeys: ["py.set_ops", "py.tuple_unpacking", "py.reconciliation_basics"],
    estimatedMinutes: 5,
    tags: ["Tier 1", "Set", "Tuple"],
  },
  dasarNote: "Dasar: operasi himpunan `&` dan `-` serta pengurutan deterministik.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: union dan difference produk terjual vs katalog warung.",
      title: "Produk Terjual vs Belum Terjual (Set Difference)",
      subtitle: "Temukan id produk katalog yang sudah laku dan yang belum pernah terjual.",
      brief:
        "Buat `id_katalog` dari `produk_warung` dan `id_terjual` dari `transaksi_warung`. Simpan ke `cek_laku` berisi list terurut `terjual` (`id_katalog & id_terjual`), `belum_laku` (`id_katalog - id_terjual`), dan `total_unik` (`len(id_katalog | id_terjual)`).",
      datasetId: "warung-kas",
      starterCode: `cek_laku = {}`,
      refCode: `id_katalog = {p["id"] for p in produk_warung}
id_terjual = {t["produk_id"] for t in transaksi_warung}
cek_laku = {
    "terjual": sorted(id_katalog & id_terjual),
    "belum_laku": sorted(id_katalog - id_terjual),
    "total_unik": len(id_katalog | id_terjual),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "cek_laku" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted", "call:len"],
        forbiddenConstructs: [],
        hiddenSeeds: ["duplicate_keys", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["id"],
      logicDisplay: "terjual = A & B  |  belum = A - B  |  unik = len(A | B)",
      construct: "set | & -",
      hint1: "Buat set `id_katalog` dan set `id_terjual` dari masing-masing list.",
      hint2: "Gunakan `&`, `-`, dan `|` untuk menghitung irisan, selisih, dan gabungan.",
      hint3: "Struktur: terjual = sorted(❬A❭ & ❬B❭); belum = sorted(❬A❭ - ❬B❭); total = len(❬A❭ | ❬B❭)",
      pitfall: "Tanpa `sorted()`, urutan elemen `set` bersifat tidak deterministik.",
      usecase: "Deteksi *dead stock* (barang katalog yang belum pernah keluar).",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: tuple unpacking untuk merangkum baris retur & faktur.",
      title: "Tuple Unpacking Pasangan (SKU, Qty) Retail",
      subtitle: "Ekstrak pasangan tuple lalu bongkar langsung di loop for.",
      brief:
        "Buat list tuple `pasangan = [(f[\"sku_id\"], f[\"qty\"]) for f in faktur_retail]`. Lakukan *tuple unpacking* `for sku_id, qty in pasangan:` untuk menghitung `sku_unik` (sorted) dan `total_qty`. Cari juga `sku_diretur` (`{r[\"sku_id\"] for r in retur_retail if r[\"sku_id\"] is not None}`). Simpan ke `audit_sku` dengan kunci `sku_terjual`, `sku_diretur`, `sku_aman` (`sku_terjual - sku_diretur`), dan `total_qty`.",
      datasetId: "toko-retail",
      starterCode: `audit_sku = {}`,
      refCode: `pasangan = [(f["sku_id"], f["qty"]) for f in faktur_retail]
sku_terjual_set = set()
total_qty = 0
for sku_id, qty in pasangan:
    sku_terjual_set.add(sku_id)
    total_qty += qty
sku_diretur_set = {r["sku_id"] for r in retur_retail if r["sku_id"] is not None}
audit_sku = {
    "sku_terjual": sorted(sku_terjual_set),
    "sku_diretur": sorted(sku_diretur_set),
    "sku_aman": sorted(sku_terjual_set - sku_diretur_set),
    "total_qty": total_qty,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "audit_sku" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["duplicate_keys", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["sku_id", "qty"],
      logicDisplay: "for sku_id, qty in pasangan: ...  |  aman = terjual - diretur",
      construct: "tuple unpacking + set difference",
      hint1: "Bongkar `(sku_id, qty)` langsung pada header `for`.",
      hint2: "Filter `r['sku_id'] is not None` saat membentuk set retur agar `sorted()` tidak error.",
      hint3: "Struktur: for ❬a, b❭ in pasangan: ...; retur = {r['sku_id'] for r in retur_retail if ❬not None❭}",
      pitfall: "Jika `None` masuk ke `set` lalu dipanggil `sorted()`, Python memicu `TypeError`.",
      usecase: "Memantau SKU bebas komplain vs SKU yang pernah diretur pelanggan.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: symmetric difference ^ untuk mencari ketidaksesuaian stok.",
      title: "Barang Gudang vs Mutasi Stok (Symmetric Diff)",
      subtitle: "Gunakan tuple unpacking dan operasi himpunan lengkap untuk audit gudang.",
      brief:
        "Bentuk set `master_id = {b[\"id\"] for b in barang_gudang}` dan `mutasi_id = {m[\"barang_id\"] for m in mutasi_stok}`. Hitung `aktif_keduanya` (`&`), `tanpa_mutasi` (`master - mutasi`), dan `beda_simetris` (`^`). Simpan ketiga list terurut ke dict `audit_gudang`.",
      datasetId: "gudang-stok",
      starterCode: `audit_gudang = {}`,
      refCode: `master_id = {b["id"] for b in barang_gudang}
mutasi_id = {m["barang_id"] for m in mutasi_stok}
audit_gudang = {
    "aktif_keduanya": sorted(master_id & mutasi_id),
    "tanpa_mutasi": sorted(master_id - mutasi_id),
    "beda_simetris": sorted(master_id ^ mutasi_id),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "audit_gudang" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["duplicate_keys", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "barang_gudang",
      targetColumns: ["id"],
      logicDisplay: "A & B (irisan)  |  A - B (selisih)  |  A ^ B (beda simetris)",
      construct: "set & / - / ^",
      hint1: "Bentuk dua set ID dari master barang dan riwayat mutasi stok.",
      hint2: "Gunakan `^` untuk menemukan elemen yang hanya muncul di salah satu himpunan.",
      hint3: "Struktur: beda_simetris = sorted(❬master_id❭ ^ ❬mutasi_id❭)",
      pitfall: "Operasi `^` sama dengan `(A - B) | (B - A)`, bukan sekadar `A - B`.",
      usecase: "Stock opname digital antara katalog gudang dan kartu mutasi.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) memeriksa irisan/selisih himpunan transaksi.",
    title: "Rekonsiliasi Set (Dinamis #{{seedTag}})",
    brief:
      "Dataset marketplace diacak ({{seedTag}}). Hitung list terurut `cocok`, `belum_cair`, dan `mutasi_asing` dari `order_marketplace` dan `mutasi_bank`, simpan ke `rekonsiliasi_set`.",
    construct: "set & / - / sorted()",
    targetDatasetVar: "order_marketplace",
    targetColumns: ["kode_order"],
    pitfall: "Selalu bungkus hasil set dengan `sorted()` agar deterministik.",
    usecase: "Rekonsiliasi otomatis harian.",
    hint1: "Gunakan set comprehension untuk `kode_order` dan `kode_referensi`.",
    hint2: "Terapkan operator `&` dan `-` lalu `sorted()`.",
    hint3: "Struktur: cocok = sorted(❬A❭ & ❬B❭); belum = sorted(❬A❭ - ❬B❭)",
    buildVariant: (seed, baseDataset) => {
      const ds = buildMutatedListDataset(baseDataset, seed);
      return {
        params: {},
        datasetOverride: ds,
        starterCode: `rekonsiliasi_set = {}`,
        refCode: `set_order = {o["kode_order"] for o in order_marketplace}
set_bank = {m["kode_referensi"] for m in mutasi_bank}
rekonsiliasi_set = {
    "cocok": sorted(set_order & set_bank),
    "belum_cair": sorted(set_order - set_bank),
    "mutasi_asing": sorted(set_bank - set_order),
}`,
        logicDisplay: "cocok = A & B  |  belum_cair = A - B  |  mutasi_asing = B - A",
      };
    },
  },
};

export const t1m16Bundle: CompactMissionBundle = {
  def: {
    id: "t1-16-def-pure-pep484",
    tier: 1,
    moduleCode: "1.6",
    datasetId: "warung-kas",
    title: "Modular def, Pure Function & PEP-484",
    subtitle: "Tulis fungsi murni tanpa mutable default argument (def f(x=[])).",
    brief:
      "Tulis fungsi `hitung_keranjang(items, diskon_list=None)` yang mengembalikan total bayar (`max(0, subtotal - total_diskon)`). Jika `diskon_list is None`, perlakukan sebagai daftar kosong tanpa memakai default mutable `[]` dan tanpa memutasi argumen pemanggil.",
    starterCode: `def hitung_keranjang(items, diskon_list=None):\n    # tulis logika di sini\n    return 0`,
    refCode: `def hitung_keranjang(items, diskon_list=None):
    """Hitung total bayar keranjang secara murni tanpa mutable default."""
    subtotal = sum(item["qty"] * item["harga"] for item in items)
    daftar_diskon = [] if diskon_list is None else diskon_list
    return max(0, subtotal - sum(daftar_diskon))`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "hitung_keranjang",
        testCalls: [
          [[{ qty: 2, harga: 10000 }, { qty: 1, harga: 15000 }]],
          [[{ qty: 3, harga: 8000 }], [5000, 1000]],
          [[{ qty: 1, harga: 5000 }], [10000]],
          [[]],
        ],
      },
      expectedOrderMatters: true,
      mustPreserveInputs: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: ["hasMutableDefault", "hasEqNone"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    logicDisplay: "def hitung_keranjang(items, diskon_list=None): return max(0, subtotal - potongan)",
    construct: "def pure function + diskon_list=None",
    hint1: "Jangan menulis `diskon_list=[]` di signature fungsi — itu adalah jebakan mutable default Python.",
    hint2: "Gunakan `diskon_list=None` lalu cek `if diskon_list is None:` di dalam tubuh fungsi.",
    hint3: "Struktur: def hitung_keranjang(items, diskon_list=None): daftar = [] if ❬cek None❭ else diskon_list; return max(0, ...)",
    pitfall: "Nilai default `[]` dibuat SEKALI saat fungsi didefinisikan dan dibagi lintas pemanggilan!",
    usecase: "Fungsi kalkulasi checkout yang aman dipanggil berkali-kali di backend dan unit test.",
    deepEquation: "def f(x=None): x = [] if x is None else x   (bukan def f(x=[]):)",
    deepConcept: "Di CPython, ekspresi default parameter dievaluasi sekali saat `def` dijalankan. Jika default berupa `[]` atau `{}`, mutasi dari satu panggilan akan bocor ke panggilan berikutnya. Pola wajib: gunakan `None` sebagai sentinel.",
    deepBad: "def tambah(item, acc=[]): acc.append(item); return acc  # bocor lintas call!",
    deepGood: "def tambah(item, acc=None): res = [] if acc is None else list(acc); res.append(item); return res",
    styleHints: {
      hitung_keranjang: {
        params: {
          items: "list[dict[str, int]]",
          diskon_list: "list[int] | None",
        },
        returns: "int",
      },
    },
    skillWeights: {
      corePython: 0.5,
      dataCleaning: 0.05,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.35,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.def_pure", "py.mutable_default", "py.pep484_hints"],
    estimatedMinutes: 7,
    tags: ["Tier 1", "Fungsi", "PEP-484"],
  },
  dasarNote: "Dasar: fungsi murni dengan sentinel `None` sebagai pengganti default mutable.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: fungsi normalisasi teks aman dengan parameter opsional.",
      title: "Fungsi Format Label Harga Rupiah",
      subtitle: "Buat fungsi murni pemformat label katalog dengan prefix opsional.",
      brief:
        "Tulis `format_label(nama, harga, prefix=\"Rp\")` yang mengembalikan string `\"<NAMA> - <prefix> <harga dengan koma>\"` (nama di-strip dan uppercase).",
      starterCode: `def format_label(nama, harga, prefix="Rp"):\n    return ""`,
      refCode: `def format_label(nama, harga, prefix="Rp"):
    nama_bersih = nama.strip().upper()
    return f"{nama_bersih} - {prefix} {harga:,.0f}"`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "format_label",
          testCalls: [
            ["  kopi tubruk ", 8000],
            ["matcha latte", 25000, "IDR"],
            ["Es Teh", 10000],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasMutableDefault"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama", "harga"],
      logicDisplay: 'f"{nama.strip().upper()} - {prefix} {harga:,.0f}"',
      construct: "def + default str param + f-string",
      hint1: "Bersihkan `nama` dengan `.strip().upper()` sebelum diformat.",
      hint2: "Gunakan parameter default `prefix='Rp'` dan format `harga:,.0f` di dalam f-string.",
      hint3: "Struktur: def format_label(nama, harga, prefix='Rp'): return f\"{❬nama bersih❭} - {prefix} {harga:,.0f}\"",
      pitfall: "Default immutable seperti `'Rp'` aman, berbeda dengan `[]` atau `{}`.",
      usecase: "Helper tampilan harga seragam lintas halaman aplikasi POS.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: fungsi pure agregasi tanpa memutasi list input.",
      title: "Fungsi Ringkas Margin Aman (Pure)",
      subtitle: "Hitung daftar margin positif tanpa mengubah list transaksi masuk.",
      brief:
        "Tulis `tambah_tag_aman(tags, tag_baru)` yang mengembalikan list BARU berisi seluruh elemen `tags` ditambah `tag_baru` (jika belum ada), tanpa memutasi list `tags` pemanggil.",
      starterCode: `def tambah_tag_aman(tags, tag_baru):\n    return []`,
      refCode: `def tambah_tag_aman(tags, tag_baru):
    hasil = list(tags)
    if tag_baru not in hasil:
        hasil.append(tag_baru)
    return hasil`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "tambah_tag_aman",
          testCalls: [
            [["promo", "qris"], "vip"],
            [["promo", "qris"], "promo"],
            [[], "baru"],
          ],
        },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasMutableDefault"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["nama"],
      logicDisplay: "hasil = list(tags)  # salin dulu sebelum .append()",
      construct: "pure copy + membership check",
      hint1: "Salin `tags` ke list baru dengan `list(tags)` sebelum memanggil `.append()`.",
      hint2: "Periksa `if tag_baru not in hasil:` sebelum menambahkan.",
      hint3: "Struktur: hasil = list(tags); if ❬belum ada❭: hasil.append(tag_baru); return hasil",
      pitfall: "Memanggil `tags.append(tag_baru)` langsung akan memutasi input dan gagal gerbang D3.",
      usecase: "Update metadata produk pada pipeline fungsional tanpa efek samping.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: fungsi hitung pajak + diskon bersyarat dengan kwargs/default aman.",
      title: "Kalkulator Total Bersih Modular",
      subtitle: "Rancang fungsi murni dengan parameter diskon dan tarif pajak opsional.",
      brief:
        "Tulis `hitung_total_bersih(harga, qty, diskon_pct=0, pajak_pct=11)` yang mengembalikan integer hasil pembulatan `round()` dari `qty * harga * (1 - diskon_pct/100) * (1 + pajak_pct/100)`.",
      starterCode: `def hitung_total_bersih(harga, qty, diskon_pct=0, pajak_pct=11):\n    return 0`,
      refCode: `def hitung_total_bersih(harga, qty, diskon_pct=0, pajak_pct=11):
    bruto = harga * qty
    setelah_diskon = bruto * (1 - diskon_pct / 100)
    return round(setelah_diskon * (1 + pajak_pct / 100))`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "hitung_total_bersih",
          testCalls: [
            [10000, 2],
            [25000, 4, 10],
            [50000, 1, 20, 0],
            [15000, 3, 5, 11],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasMutableDefault"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "round(harga * qty * (1 - diskon/100) * (1 + pajak/100))",
      construct: "def multi-default params",
      hint1: "Hitung `bruto = harga * qty`, lalu kurangi diskon persen.",
      hint2: "Kalikan hasil setelah diskon dengan `(1 + pajak_pct / 100)` dan bungkus dengan `round()`.",
      hint3: "Struktur: bruto = harga * qty; net = bruto * (1 - diskon_pct / 100); return round(net * ...)",
      pitfall: "Menukar urutan pengurangan diskon dan penambahan pajak menghasilkan nilai identik di perkalian, namun jangan sampai menjumlahkan persen langsung.",
      usecase: "Modul kalkulasi harga akhir di keranjang belanja e-commerce.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) menguji batas minimal diskon {{minBiaya}}.",
    title: "Fungsi Keranjang + Biaya Layanan Rp {{minBiaya}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Tulis `hitung_keranjang(items, diskon_list=None)` yang mengembalikan `max({{minBiaya}}, subtotal - sum(diskon))` secara murni tanpa mutable default.",
    construct: "def + diskon_list=None",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Gunakan batas bawah {{minBiaya}} dan sentinel `None`.",
    usecase: "Aturan minimum order dinamis pada platform pesan-antar.",
    hint1: "Hindari `diskon_list=[]` di signature fungsi.",
    hint2: "Kembalikan `max({{minBiaya}}, subtotal - sum(daftar_diskon))`.",
    hint3: "Struktur: daftar = [] if diskon_list is None else diskon_list; return max({{minBiaya}}, ...)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m16:${seed}`));
      const minBiaya = [0, 1000, 2000][Math.floor(rng() * 3)];
      return {
        params: { minBiaya },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def hitung_keranjang(items, diskon_list=None):\n    return 0`,
        refCode: `def hitung_keranjang(items, diskon_list=None):
    subtotal = sum(item["qty"] * item["harga"] for item in items)
    daftar_diskon = [] if diskon_list is None else diskon_list
    return max(${minBiaya}, subtotal - sum(daftar_diskon))`,
        logicDisplay: `max(${minBiaya}, subtotal - sum(diskon))`,
      };
    },
  },
};

export const t1m17Bundle: CompactMissionBundle = {
  def: {
    id: "t1-17-boss-kas-kecil-kafe",
    tier: 1,
    moduleCode: "1.7",
    isBoss: true,
    datasetId: "kafe-pos",
    title: "Boss 1: Laporan Kas Kecil & Rekap Harian Kafe",
    subtitle: "Gabungkan Decimal, is None, dict lookup, sorted(), dan set untuk laporan tutup buku kafe.",
    brief:
      "Bangun laporan tutup buku `laporan_kafe` dari `cabang_kafe`, `menu_kafe`, dan `pesanan_kafe`: hitung `jumlah_lunas`, `jumlah_batal`, `omzet_lunas` (Decimal → `int`), `ppn_11` (`ROUND_HALF_UP` dari `omzet_lunas`), `omzet_per_kota` (dict), `kota_aktif` (sorted list), dan `tanpa_promo` (jumlah pesanan Lunas dengan `kode_promo is None`).",
    starterCode: `from decimal import Decimal, ROUND_HALF_UP\nlaporan_kafe = {}`,
    refCode: `from decimal import Decimal, ROUND_HALF_UP
kota_map = {c["id"]: c["kota"] for c in cabang_kafe}
jumlah_lunas = 0
jumlah_batal = 0
tanpa_promo = 0
omzet_dec = Decimal("0")
omzet_per_kota = {}
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        jumlah_lunas += 1
        netto_dec = Decimal(str(o["qty"])) * (Decimal(str(o["harga_satuan"])) - Decimal(str(o["diskon_unit"])))
        omzet_dec += netto_dec
        kota = kota_map[o["cabang_id"]]
        omzet_per_kota[kota] = omzet_per_kota.get(kota, 0) + int(netto_dec)
        if o["kode_promo"] is None or not str(o["kode_promo"]).strip():
            tanpa_promo += 1
    else:
        jumlah_batal += 1
ppn_dec = (omzet_dec * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
laporan_kafe = {
    "jumlah_lunas": jumlah_lunas,
    "jumlah_batal": jumlah_batal,
    "omzet_lunas": int(omzet_dec),
    "ppn_11": int(ppn_dec),
    "omzet_per_kota": omzet_per_kota,
    "kota_aktif": sorted(omzet_per_kota.keys()),
    "tanpa_promo": tanpa_promo,
}`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "laporan_kafe" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:decimal", "call:Decimal", "call:get", "call:sorted"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 4,
    },
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status", "kode_promo"],
    logicDisplay: "join kota_map + filter Lunas + Decimal PPN + dict.get() + sorted()",
    construct: "Boss Tier 1 integrasi lengkap",
    hint1: "Pecah tugas menjadi peta `kota_map`, satu loop agregasi pesanan Lunas/Batal, lalu perhitungan PPN Decimal di luar loop.",
    hint2: "Gunakan `is None` untuk `kode_promo`, `dict.get()` untuk `omzet_per_kota`, dan `sorted()` untuk `kota_aktif`.",
    hint3: "Struktur: kota_map = {...}; for o in pesanan_kafe: if ❬lunas❭: ❬update Decimal, kota, promo❭; ppn = (omzet_dec * Decimal('0.11')).quantize(...)",
    pitfall: "Jangan pakai `== None` pada `kode_promo` dan pastikan `omzet_dec` memakai `Decimal` sejak dalam loop.",
    usecase: "Laporan tutup kasir harian yang dikirim ke pemilik jaringan kafe.",
    deepEquation: "Rekap = Join(O(1)) + Filter(Lunas) + Decimal(PPN) + GroupBy(dict.get)",
    deepConcept: "Boss Tier 1 menyatukan seluruh fondasi struktur data Python: presisi `Decimal`, keamanan `is None`, efisiensi `dict` lookup, agregasi `.get()`, dan keteraturan `sorted()`.",
    deepBad: "Loop bersarang O(n*m), float PPN, == None, dan output tanpa urutan pasti.",
    deepGood: "Satu lintasan O(n) dengan lookup dict, Decimal ROUND_HALF_UP, dan is None.",
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.15,
      pandasAnalytics: 0.15,
      architecturePerformance: 0.1,
      speedShortcuts: 0.1,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.boss_t1", "py.decimal_exact", "py.dict_get", "py.none_identity"],
    estimatedMinutes: 12,
    tags: ["Boss", "Tier 1", "Kafe POS"],
  },
  dasarNote: "Dasar: integrasi seluruh konsep Tier 1 pada laporan tutup buku kafe.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: rekap kas harian per kasir warung dengan Decimal.",
      title: "Laporan Kas Kecil Warung per Kasir",
      subtitle: "Rekap omzet, PPN 11%, dan jumlah transaksi tanpa catatan per kasir.",
      brief:
        "Buat `harga_map` dari `produk_warung`. Iterasi `transaksi_warung` dan susun `rekap_kas_warung` berisi `total_omzet`, `ppn_11` (Decimal ROUND_HALF_UP), `tanpa_catatan` (`catatan is None`), dan `omzet_per_kasir` (dict.get).",
      datasetId: "warung-kas",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\nrekap_kas_warung = {}`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
harga_map = {p["id"]: p["harga"] for p in produk_warung}
total_dec = Decimal("0")
tanpa_catatan = 0
omzet_per_kasir = {}
for t in transaksi_warung:
    netto = Decimal(str(t["qty"])) * (Decimal(str(harga_map[t["produk_id"]])) - Decimal(str(t["diskon_unit"])))
    total_dec += netto
    k = t["kasir"]
    omzet_per_kasir[k] = omzet_per_kasir.get(k, 0) + int(netto)
    if t["catatan"] is None or not str(t["catatan"]).strip():
        tanpa_catatan += 1
ppn_dec = (total_dec * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
rekap_kas_warung = {
    "total_omzet": int(total_dec),
    "ppn_11": int(ppn_dec),
    "tanpa_catatan": tanpa_catatan,
    "omzet_per_kasir": omzet_per_kasir,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "rekap_kas_warung" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "call:get"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "transaksi_warung",
      targetColumns: ["produk_id", "qty", "diskon_unit", "kasir", "catatan"],
      logicDisplay: "join harga_map + Decimal PPN + dict.get(kasir) + is None",
      construct: "Decimal + dict.get + is None",
      hint1: "Bangun `harga_map` dari `produk_warung`.",
      hint2: "Akumulasikan omzet dalam `Decimal` dan hitung PPN dengan `ROUND_HALF_UP`.",
      hint3: "Struktur: harga_map = {...}; for t in transaksi_warung: ❬update total_dec, omzet_per_kasir, tanpa_catatan❭",
      pitfall: "Jangan lupa mengalikan `qty` dengan `(harga - diskon_unit)`.",
      usecase: "Tutup kasir warung per shift dan perhitungan kewajiban PPN.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: audit stok minimum & set barang bermutasi gudang.",
      title: "Laporan Operasional Gudang & Restock",
      subtitle: "Gabungkan dict pemasok, set barang aktif, dan daftar restock terurut.",
      brief:
        "Buat `pemasok_map` (`id -> nama_pemasok`) dan set `barang_bermutasi`. Iterasi `barang_gudang` untuk menyusun `laporan_gudang`: `perlu_restock` (list kode barang terurut dengan `stok_aktual < stok_minimum`), `nilai_aset_stok` (`sum(stok_aktual * harga_beli)`), dan `jumlah_per_pemasok` (dict nama pemasok -> jumlah SKU).",
      datasetId: "gudang-stok",
      starterCode: `laporan_gudang = {}`,
      refCode: `pemasok_map = {p["id"]: p["nama_pemasok"] for p in pemasok}
barang_bermutasi = {m["barang_id"] for m in mutasi_stok}
perlu_restock = []
nilai_aset_stok = 0
jumlah_per_pemasok = {}
for b in barang_gudang:
    nilai_aset_stok += b["stok_aktual"] * b["harga_beli"]
    if b["stok_aktual"] < b["stok_minimum"]:
        perlu_restock.append(b["kode_barang"])
    nm = pemasok_map[b["pemasok_id"]]
    jumlah_per_pemasok[nm] = jumlah_per_pemasok.get(nm, 0) + 1
laporan_gudang = {
    "perlu_restock": sorted(perlu_restock),
    "nilai_aset_stok": nilai_aset_stok,
    "jumlah_per_pemasok": jumlah_per_pemasok,
    "id_bermutasi": sorted(barang_bermutasi),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "laporan_gudang" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:get", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "barang_gudang",
      targetColumns: ["kode_barang", "pemasok_id", "stok_aktual", "stok_minimum", "harga_beli"],
      logicDisplay: "restock = sorted([b['kode_barang'] where stok < min])",
      construct: "dict.get + set + sorted",
      hint1: "Buat peta pemasok dan set `id` barang yang muncul di `mutasi_stok`.",
      hint2: "Urutkan `perlu_restock` dan `id_bermutasi` dengan `sorted()`.",
      hint3: "Struktur: for b in barang_gudang: ❬cek stok < min, hitung aset, increment pemasok❭",
      pitfall: "Tanpa `sorted()`, hasil gagal pada seed `shuffle_order`.",
      usecase: "Ringkasan pagi tim logistik untuk pengajuan PO restock.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: laporan keuangan gabungan retail (faktur, SKU, retur).",
      title: "Ringkasan Keuangan Retail & Retur",
      subtitle: "Rekonsiliasi faktur, lookup SKU, dan himpunan SKU diretur dalam satu laporan.",
      brief:
        "Dari `sku_retail`, `faktur_retail`, dan `retur_retail`, susun `laporan_retail`: `total_dpp` (Decimal → int, setelah diskon persen), `total_ppn` (11% ROUND_HALF_UP), `sku_diretur` (sorted list `sku_id` non-None), dan `qty_per_faktur` (dict `no_faktur -> qty`).",
      datasetId: "toko-retail",
      starterCode: `from decimal import Decimal, ROUND_HALF_UP\nlaporan_retail = {}`,
      refCode: `from decimal import Decimal, ROUND_HALF_UP
harga_map = {s["id"]: Decimal(str(s["harga_jual"])) for s in sku_retail}
total_dpp = Decimal("0")
qty_per_faktur = {}
for f in faktur_retail:
    bruto = Decimal(str(f["qty"])) * harga_map[f["sku_id"]]
    pot = (bruto * Decimal(str(f["diskon_pct"])) / Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    total_dpp += bruto - pot
    qty_per_faktur[f["no_faktur"]] = qty_per_faktur.get(f["no_faktur"], 0) + f["qty"]
total_ppn = (total_dpp * Decimal("0.11")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
sku_diretur = sorted({r["sku_id"] for r in retur_retail if r["sku_id"] is not None})
laporan_retail = {
    "total_dpp": int(total_dpp),
    "total_ppn": int(total_ppn),
    "sku_diretur": sku_diretur,
    "qty_per_faktur": qty_per_faktur,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "laporan_retail" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:decimal", "call:Decimal", "call:get", "call:sorted"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["no_faktur", "sku_id", "qty", "diskon_pct"],
      logicDisplay: "dpp = Σ(bruto - diskon) Decimal  |  ppn = 11% ROUND_HALF_UP",
      construct: "Decimal + dict.get + set + is not None",
      hint1: "Pastikan `r['sku_id'] is not None` disaring sebelum masuk `sorted()`.",
      hint2: "Bulatkan tiap potongan faktur dan PPN akhir memakai `ROUND_HALF_UP`.",
      hint3: "Struktur: harga_map = {...}; for f in faktur_retail: ❬hitung dpp & qty_per_faktur❭",
      pitfall: "Menggunakan float untuk diskon persen menyebabkan selisih pembulatan pajak.",
      usecase: "Closing laporan penjualan & retur toko retail akhir bulan.",
    },
  ],
  dynamic: {
    note: "Skenario Boss 1 dinamis ({{seedTag}}) dengan tarif PPN {{tarifPct}}%.",
    title: "Laporan Kas Kecil Kafe — PPN {{tarifPct}}% (Dinamis #{{seedTag}})",
    brief:
      "Dataset kafe diacak ({{seedTag}}). Susun `laporan_kafe` seperti misi Boss 1 namun gunakan tarif PPN {{tarifPct}}%.",
    construct: "Boss Tier 1 + Decimal",
    targetDatasetVar: "pesanan_kafe",
    targetColumns: ["cabang_id", "qty", "harga_satuan", "diskon_unit", "status", "kode_promo"],
    pitfall: "Gunakan tarif {{tarifPct}}% (`Decimal('{{tarifDec}}')`) sesuai soal.",
    usecase: "Penyesuaian tutup buku otomatis saat tarif pajak berubah.",
    hint1: "Pakai struktur Boss 1 dengan `kota_map` dan `Decimal`.",
    hint2: "Ganti pengali pajak menjadi `Decimal('{{tarifDec}}')`.",
    hint3: "Struktur: ppn_dec = (omzet_dec * Decimal('{{tarifDec}}')).quantize(Decimal('1'), rounding=ROUND_HALF_UP)",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m17:${seed}`));
      const tarifPct = [10, 11, 12][Math.floor(rng() * 3)];
      const tarifDec = `0.${tarifPct}`;
      return {
        params: { tarifPct, tarifDec },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from decimal import Decimal, ROUND_HALF_UP\nlaporan_kafe = {}`,
        refCode: `from decimal import Decimal, ROUND_HALF_UP
kota_map = {c["id"]: c["kota"] for c in cabang_kafe}
jumlah_lunas = 0
jumlah_batal = 0
tanpa_promo = 0
omzet_dec = Decimal("0")
omzet_per_kota = {}
for o in pesanan_kafe:
    if o["status"] == "Lunas":
        jumlah_lunas += 1
        netto_dec = Decimal(str(o["qty"])) * (Decimal(str(o["harga_satuan"])) - Decimal(str(o["diskon_unit"])))
        omzet_dec += netto_dec
        kota = kota_map[o["cabang_id"]]
        omzet_per_kota[kota] = omzet_per_kota.get(kota, 0) + int(netto_dec)
        if o["kode_promo"] is None or not str(o["kode_promo"]).strip():
            tanpa_promo += 1
    else:
        jumlah_batal += 1
ppn_dec = (omzet_dec * Decimal("${tarifDec}")).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
laporan_kafe = {
    "jumlah_lunas": jumlah_lunas,
    "jumlah_batal": jumlah_batal,
    "omzet_lunas": int(omzet_dec),
    "ppn_11": int(ppn_dec),
    "omzet_per_kota": omzet_per_kota,
    "kota_aktif": sorted(omzet_per_kota.keys()),
    "tanpa_promo": tanpa_promo,
}`,
        logicDisplay: `ppn = round_half_up(omzet_dec * Decimal('${tarifDec}'))`,
      };
    },
  },
};
