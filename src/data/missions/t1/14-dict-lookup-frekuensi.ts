import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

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
