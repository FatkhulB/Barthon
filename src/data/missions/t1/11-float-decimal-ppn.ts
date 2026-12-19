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
