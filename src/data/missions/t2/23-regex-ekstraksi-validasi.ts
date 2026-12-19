import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t2m23Bundle: CompactMissionBundle = {
  def: {
    id: "t2-23-regex-ekstraksi-validasi",
    tier: 2,
    moduleCode: "2.3",
    datasetId: "gudang-stok",
    title: "Regex (re) untuk Ekstraksi & Validasi",
    subtitle: "Gunakan re.search, re.findall, re.sub, dan named group pada catatan operasional.",
    brief:
      "Gunakan modul `re` untuk mengekstrak angka diskon dari field `keterangan` di `mutasi_stok` yang memuat pola `Diskon <angka>` (misalnya `\"Diskon 10% pemasok\"` → `10`, `\"Diskon 10rb tunai\"` → `10`). Simpan list `diskon_ditemukan` berisi integer semua angka yang cocok (urut sesuai kemunculan).",
    starterCode: `import re\ndiskon_ditemukan = []`,
    refCode: `import re
diskon_ditemukan = []
for m in mutasi_stok:
    ket = m["keterangan"]
    if ket is not None:
        hit = re.search(r"diskon\\s+(?P<nilai>\\d+)", ket, flags=re.IGNORECASE)
        if hit:
            diskon_ditemukan.append(int(hit.group("nilai")))`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "diskon_ditemukan" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:re", "call:search"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["dirty_text", "none_nan"],
      targetAttempts: 3,
    },
    targetDatasetVar: "mutasi_stok",
    targetColumns: ["keterangan"],
    logicDisplay: 're.search(r"diskon\\s+(?P<nilai>\\d+)", ket, flags=re.IGNORECASE)',
    construct: "re.search + named group (?P<nilai>...)",
    hint1: "Gunakan raw string `r\"...\"` dan flag `re.IGNORECASE` agar tahan perubahan huruf besar/kecil.",
    hint2: "Gunakan named group `(?P<nilai>\\d+)` dan cek `if hit:` sebelum mengambil `.group('nilai')`.",
    hint3: "Struktur: hit = re.search(r'diskon\\s+(?P<nilai>\\d+)', ❬ket❭, flags=re.IGNORECASE); if hit: int(hit.group('nilai'))",
    pitfall: "Tanpa `re.IGNORECASE`, seed `dirty_text` (huruf kecil/besar acak) tidak akan cocok.",
    usecase: "Ekstraksi otomatis nominal promo, nomor PO, atau kode tracking dari catatan bebas.",
    deepEquation: 'r"diskon\\s+(?P<nilai>\\d+)"  →  hit.group("nilai")',
    deepConcept: "Modul `re` mengenali pola teks terstruktur di dalam kalimat bebas. Selalu awali pola dengan `r\"...\"` (*raw string*) agar backslash tidak dimakan parser string Python.",
    deepBad: 're.search("diskon \\d+", ket).group()  # crash jika None & tanpa raw string',
    deepGood: 'm = re.search(r"diskon\\s+(?P<nilai>\\d+)", ket, re.IGNORECASE)\nif m: val = int(m.group("nilai"))',
    skillWeights: {
      corePython: 0.3,
      dataCleaning: 0.55,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.05,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.regex_search", "py.regex_named_group", "py.regex_clean"],
    estimatedMinutes: 7,
    tags: ["Tier 2", "Regex", "re"],
  },
  dasarNote: "Dasar: `re.search` case-insensitive dengan named group dan null guard.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: re.findall untuk mengambil semua kode SKU dari teks.",
      title: "Validasi Format Kode Barang (re.fullmatch)",
      subtitle: "Validasi seluruh kode SKU retail cocok pola 3 huruf - 3 digit.",
      brief:
        "Gunakan `re.fullmatch(r\"[A-Z]{3}-\\d{3}\", ...)` untuk memeriksa `sku` pada `sku_retail` (setelah `.strip().upper()`). Simpan list terurut `sku_valid`.",
      datasetId: "toko-retail",
      starterCode: `import re\nsku_valid = []`,
      refCode: `import re
sku_valid = sorted(
    s["sku"].strip().upper()
    for s in sku_retail
    if s["sku"] is not None and re.fullmatch(r"[A-Z]{3}-\\d{3}", s["sku"].strip().upper())
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "sku_valid" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:re", "call:fullmatch"],
        forbiddenConstructs: [],
        hiddenSeeds: ["dirty_text", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku"],
      logicDisplay: 're.fullmatch(r"[A-Z]{3}-\\d{3}", sku)',
      construct: "re.fullmatch() validasi",
      hint1: "Normalisasi dengan `.strip().upper()` sebelum validasi regex.",
      hint2: "Gunakan `re.fullmatch()` agar string dengan akhiran ekstra tidak ikut lolos.",
      hint3: "Struktur: re.fullmatch(r'[A-Z]{3}-\\d{3}', ❬sku_bersih❭)",
      pitfall: "`re.match()` hanya mengecek awal string sehingga `'ELK-101XYZ'` tetap dianggap cocok!",
      usecase: "Validasi kode SKU, nomor KTP, atau format NPWP saat impor CSV.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: re.sub untuk membersihkan non-digit dari nomor telepon.",
      title: "Hapus Karakter Non-Digit dengan re.sub()",
      subtitle: "Ubah nomor telepon dengan simbol apa pun menjadi angka murni.",
      brief:
        "Iterasi `pemasok`. Gunakan `re.sub(r\"\\D+\", \"\", ...)` pada `telepon` yang tidak `None` untuk membentuk list dict `hasil_telp` berisi `{nama, digit}` (jika `None`, `digit` = `\"\"`).",
      starterCode: `import re\nhasil_telp = []`,
      refCode: `import re
hasil_telp = [
    {
        "nama": p["nama_pemasok"].strip() if p["nama_pemasok"] is not None else "",
        "digit": "" if p["telepon"] is None else re.sub(r"\\D+", "", str(p["telepon"])),
    }
    for p in pemasok
]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_telp" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:re", "call:sub"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["dirty_text", "none_nan"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pemasok",
      targetColumns: ["nama_pemasok", "telepon"],
      logicDisplay: 're.sub(r"\\D+", "", telp)',
      construct: "re.sub() sanitasi",
      hint1: "Pola `\\D+` mencocokkan semua karakter selain digit angka.",
      hint2: "Ganti `\\D+` dengan string kosong `\"\"` memakai `re.sub()`.",
      hint3: "Struktur: digit = '' if t is None else re.sub(r'\\D+', '', str(t))",
      pitfall: "Jangan lupa `is None` guard agar telepon kosong tidak crash.",
      usecase: "Menyeragamkan format telepon `+62 812-3456-7890` atau `(021) 555-1234`.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: re.findall untuk mengekstrak tahun & nomor urut dari faktur.",
      title: "Ekstrak Pola Faktur dengan re.findall()",
      subtitle: "Ambil seluruh grup angka dari nomor faktur retail ke struktur tuple.",
      brief:
        "Iterasi `faktur_retail` (urut `no_faktur`). Pakai `re.findall(r\"\\d+\", f[\"no_faktur\"])` untuk mengekstrak `[tahun, urut]` dan simpan ke list `meta_faktur` berupa dict `{\"no_faktur\": ..., \"tahun\": int(...), \"urut\": int(...)}`.",
      datasetId: "toko-retail",
      starterCode: `import re\nmeta_faktur = []`,
      refCode: `import re
meta_faktur = []
for f in sorted(faktur_retail, key=lambda x: x["no_faktur"]):
    angka = re.findall(r"\\d+", f["no_faktur"])
    meta_faktur.append({
        "no_faktur": f["no_faktur"],
        "tahun": int(angka[0]),
        "urut": int(angka[1]),
    })`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "meta_faktur" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:re", "call:findall", "call:sorted"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "faktur_retail",
      targetColumns: ["no_faktur"],
      logicDisplay: 're.findall(r"\\d+", "INV-2026-01") -> ["2026", "01"]',
      construct: "re.findall() + sorted()",
      hint1: "Urutkan `faktur_retail` berdasarkan `no_faktur` terlebih dahulu.",
      hint2: "Ambil semua segmen angka dengan `re.findall(r'\\d+', ...)` lalu konversi ke `int`.",
      hint3: "Struktur: angka = re.findall(r'\\d+', f['no_faktur']); tahun = int(angka[0]); urut = int(angka[1])",
      pitfall: "Tanpa `sorted()`, output gagal pada seed `shuffle_order`.",
      usecase: "Memecah kode dokumen akuntansi untuk penomoran ulang tahun fiskal.",
    },
  ],
  dynamic: {
    note: "Skenario regex dinamis ({{seedTag}}) mencari kata kunci '{{keyword}}'.",
    title: "Ekstraksi Regex '{{keyword}}' (Dinamis #{{seedTag}})",
    brief:
      "Dataset gudang diacak ({{seedTag}}). Cari angka setelah kata `{{keyword}}` (case-insensitive) pada `keterangan` di `mutasi_stok` dan simpan ke list `diskon_ditemukan`.",
    construct: "re.search() + IGNORECASE",
    targetDatasetVar: "mutasi_stok",
    targetColumns: ["keterangan"],
    pitfall: "Pastikan regex tetap case-insensitive (`re.IGNORECASE`).",
    usecase: "Ekstraksi pola log bebas dinamis.",
    hint1: "Gunakan `re.search(r'{{keyword}}\\s+(\\d+)', ket, re.IGNORECASE)`.",
    hint2: "Abaikan `keterangan is None`.",
    hint3: "Struktur: hit = re.search(r'{{keyword}}\\s+(?P<nilai>\\d+)', ket, re.IGNORECASE)",
    buildVariant: (seed, baseDataset) => {
      const ds = buildMutatedListDataset(baseDataset, seed);
      return {
        params: { keyword: "diskon" },
        datasetOverride: ds,
        starterCode: `import re\ndiskon_ditemukan = []`,
        refCode: `import re
diskon_ditemukan = []
for m in mutasi_stok:
    ket = m["keterangan"]
    if ket is not None:
        hit = re.search(r"diskon\\s+(?P<nilai>\\d+)", ket, flags=re.IGNORECASE)
        if hit:
            diskon_ditemukan.append(int(hit.group("nilai")))`,
        logicDisplay: 're.search(r"diskon\\s+(?P<nilai>\\d+)", ket, re.IGNORECASE)',
      };
    },
  },
};
