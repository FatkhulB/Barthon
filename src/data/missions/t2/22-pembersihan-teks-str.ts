import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t2m22Bundle: CompactMissionBundle = {
  def: {
    id: "t2-22-pembersihan-teks-str",
    tier: 2,
    moduleCode: "2.2",
    datasetId: "gudang-stok",
    title: "Pembersihan Teks Forensik (str)",
    subtitle: "Normalisasi spasi, kapitalisasi, dan awalan string dengan .strip(), .title(), .replace(), removeprefix().",
    brief:
      "Iterasi `pemasok`. Bersihkan `nama_pemasok` dengan `.strip().title()` dan `kota` dengan `.strip().upper()` (jika `None`, ganti `\"-\"`). Simpan hasilnya ke list `kontak_bersih` berisi dict `{\"nama\": ..., \"kota\": ...}`.",
    starterCode: `kontak_bersih = []`,
    refCode: `kontak_bersih = [
    {
        "nama": p["nama_pemasok"].strip().title() if p["nama_pemasok"] is not None else "-",
        "kota": p["kota"].strip().upper() if p["kota"] is not None else "-",
    }
    for p in pemasok
]`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "kontak_bersih" },
      expectedOrderMatters: true,
      requiredConstructs: ["call:strip"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["dirty_text", "none_nan"],
      targetAttempts: 3,
    },
    targetDatasetVar: "pemasok",
    targetColumns: ["nama_pemasok", "kota"],
    logicDisplay: "nama = s.strip().title()  |  kota = s.strip().upper()",
    construct: "str.strip() / .title() / .upper()",
    hint1: "Terapkan `.strip()` agar kebal terhadap spasi kotor pada seed `dirty_text`.",
    hint2: "Gunakan `.title()` untuk nama pemasok, `.upper()` untuk kota, dan `is not None` untuk menjaga seed `none_nan`.",
    hint3: "Struktur: 'nama': p['nama_pemasok'].strip().title() if ❬not None❭ else '-'",
    pitfall: "Tanpa `.strip()` dan normalisasi huruf besar/kecil, teks kotor langsung gagal mencocokkan referensi.",
    usecase: "Membersihkan master data vendor dari input form atau ekspor Excel berantakan.",
    deepEquation: "s.strip() → buang spasi tepi  |  .title() / .upper() → seragamkan kasus",
    deepConcept: "Data teks dari pengguna hampir selalu kotor: spasi ganda, huruf acak, atau prefix tak seragam. Method string Python bersifat *immutable* (mengembalikan string baru), sehingga aman dirangkai (*chaining*).",
    deepBad: "nama = p['nama_pemasok']  # spasi & huruf acak bocor ke laporan",
    deepGood: "nama = p['nama_pemasok'].strip().title()",
    skillWeights: {
      corePython: 0.3,
      dataCleaning: 0.55,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.0,
      speedShortcuts: 0.1,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.str_cleaning", "py.strip_case", "py.dirty_text_defense"],
    estimatedMinutes: 5,
    tags: ["Tier 2", "String", "Cleaning"],
  },
  dasarNote: "Dasar: rantai `.strip().title()` dan `.strip().upper()` yang tahan `dirty_text`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: normalisasi kode barang dengan removeprefix dan join.",
      title: "Normalisasi Kode Barang & Tag Lokasi",
      subtitle: "Hapus awalan kode dengan removeprefix() dan gabungkan kembali memakai join().",
      brief:
        "Iterasi `gudang`. Ambil kode setelah prefix `\"GDG-\"` menggunakan `.strip().upper().removeprefix(\"GDG-\")` dan bentuk `kode_gabung` berupa string semua kode pendek dipisahkan `\" | \"` (terurut naik).",
      starterCode: `kode_gabung = ""`,
      refCode: `kode_pendek = sorted(
    g["kode_gudang"].strip().upper().removeprefix("GDG-")
    for g in gudang
    if g["kode_gudang"] is not None
)
kode_gabung = " | ".join(kode_pendek)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "kode_gabung" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:removeprefix", "call:join"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "gudang",
      targetColumns: ["kode_gudang"],
      logicDisplay: '" | ".join(sorted(k.strip().upper().removeprefix("GDG-")))',
      construct: "removeprefix() + ' | '.join()",
      hint1: "Panggil `.strip().upper()` sebelum `.removeprefix('GDG-')`.",
      hint2: "Urutkan hasilnya dengan `sorted()` lalu gabungkan memakai `' | '.join(...)`.",
      hint3: "Struktur: kode = sorted(g['kode_gudang'].strip().upper().removeprefix('GDG-') ...); ' | '.join(kode)",
      pitfall: "Jangan pakai `.lstrip('GDG-')` karena itu menghapus karakter per huruf, bukan prefix utuh!",
      usecase: "Membersihkan kode cabang/SKU dari berbagai sistem gudang sebelum digabung.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: membersihkan nomor telepon pemasok menjadi digit murni.",
      title: "Sanitasi Nomor Telepon Pemasok",
      subtitle: "Hapus tanda hubung dan spasi pada telepon menggunakan .replace().",
      brief:
        "Iterasi `pemasok`. Bersihkan `telepon`: jika `None` beri `\"KOSONG\"`, selain itu hapus `\"-\"` dan spasi memakai `.replace()`, lalu simpan ke list `telp_bersih` berisi `{nama, telp}` (nama di-strip dan uppercase).",
      starterCode: `telp_bersih = []`,
      refCode: `telp_bersih = []
for p in pemasok:
    t = p["telepon"]
    bersih = "KOSONG" if t is None else str(t).replace("-", "").replace(" ", "").strip()
    nm = "-" if p["nama_pemasok"] is None else p["nama_pemasok"].strip().upper()
    telp_bersih.append({"nama": nm, "telp": bersih})`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "telp_bersih" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:replace", "call:strip"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["dirty_text", "none_nan"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pemasok",
      targetColumns: ["nama_pemasok", "telepon"],
      logicDisplay: 't.replace("-", "").replace(" ", "").strip()',
      construct: "str.replace() + .strip()",
      hint1: "Tangani nilai `telepon is None` menjadi `'KOSONG'`.",
      hint2: "Rangkai `.replace('-', '').replace(' ', '').strip()` pada string telepon.",
      hint3: "Struktur: bersih = 'KOSONG' if t is None else str(t).replace('-', '').replace(' ', '').strip()",
      pitfall: "Tanpa cek `is None`, pemanggilan `.replace()` akan melempar `AttributeError`.",
      usecase: "Standardisasi nomor telepon sebelum deduplikasi kontak CRM.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: membuat slug URL bersih dari nama produk warung.",
      title: "Generator Slug Katalog Produk",
      subtitle: "Ubah nama produk menjadi slug lowercase bertanda hubung dengan split/join.",
      brief:
        "Untuk tiap produk di `produk_warung`, ubah `nama` menjadi slug URL: huruf kecil, spasi ganda/tepi dirapikan lewat `.lower().split()` lalu digabung dengan `\"-\"` (`\"-\".join(...)`). Simpan list terurut dict `{kode, slug}` ke `katalog_slug`.",
      datasetId: "warung-kas",
      starterCode: `katalog_slug = []`,
      refCode: `katalog_slug = sorted(
    [
        {"kode": p["kode"].strip().upper(), "slug": "-".join(p["nama"].lower().split())}
        for p in produk_warung
    ],
    key=lambda x: x["kode"],
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "katalog_slug" },
        expectedOrderMatters: true,
        requiredConstructs: ["call:split", "call:join", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["kode", "nama"],
      logicDisplay: '"-".join(nama.lower().split())',
      construct: ".split() + '-'.join()",
      hint1: "`.split()` tanpa argumen otomatis membuang spasi tepi dan spasi ganda di tengah.",
      hint2: "Gabungkan hasil `.lower().split()` menggunakan `'-'.join(...)` lalu urutkan menurut `kode`.",
      hint3: "Struktur: slug = '-'.join(p['nama'].lower().split())",
      pitfall: "Memakai `.replace(' ', '-')` akan meninggalkan tanda `---` ganda jika input memiliki banyak spasi.",
      usecase: "Pembuatan URL produk SEO-friendly pada toko online.",
    },
  ],
  dynamic: {
    note: "Skenario dinamis ({{seedTag}}) dengan pemisah '{{sep}}'.",
    title: "Normalisasi Pemasok (Dinamis #{{seedTag}})",
    brief:
      "Dataset gudang diacak ({{seedTag}}). Bersihkan `pemasok` menjadi list `kontak_bersih` berisi `{nama, kota}` (`nama` = `.strip().title()`, `kota` = `.strip().upper()` atau `'{{missing}}'`).",
    construct: "str.strip() / .title() / .upper()",
    targetDatasetVar: "pemasok",
    targetColumns: ["nama_pemasok", "kota"],
    pitfall: "Gunakan label fallback `'{{missing}}'` untuk nilai None.",
    usecase: "Sanitasi cepat data vendor lintas cabang.",
    hint1: "Tangani nilai `None` memakai `is not None`.",
    hint2: "Rangkai `.strip().title()` untuk nama dan `.strip().upper()` untuk kota.",
    hint3: "Struktur: kota = p['kota'].strip().upper() if p['kota'] is not None else '{{missing}}'",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m22:${seed}`));
      const missing = ["-", "TIDAK DIKETAHUI", "N/A"][Math.floor(rng() * 3)];
      return {
        params: { missing, sep: "-" },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `kontak_bersih = []`,
        refCode: `kontak_bersih = [
    {
        "nama": p["nama_pemasok"].strip().title() if p["nama_pemasok"] is not None else ${JSON.stringify(missing)},
        "kota": p["kota"].strip().upper() if p["kota"] is not None else ${JSON.stringify(missing)},
    }
    for p in pemasok
]`,
        logicDisplay: `fallback = '${missing}'`,
      };
    },
  },
};
