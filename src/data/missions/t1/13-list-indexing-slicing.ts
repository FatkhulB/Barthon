import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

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
