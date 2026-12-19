import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m54Bundle: CompactMissionBundle = {
  def: {
    id: "t5-54-memori-aliasing-deepcopy",
    tier: 5,
    moduleCode: "5.4",
    datasetId: "warung-kas",
    title: "Memori, Aliasing, deepcopy & Late-Binding",
    subtitle: "Gunakan copy.deepcopy() agar perubahan pada dict bersarang tidak bocor ke input asli.",
    brief:
      "Tulis fungsi `naikkan_harga_aman(items, tambah)` yang mengembalikan list BARU berisi salinan tiap dict dengan `harga` ditambah `tambah`, TANPA mengubah `items` asli maupun dict di dalamnya (*non-aliasing*). Gunakan `copy.deepcopy`.",
    starterCode: `import copy\ndef naikkan_harga_aman(items, tambah):\n    return []`,
    refCode: `import copy

def naikkan_harga_aman(items, tambah):
    salinan = copy.deepcopy(items)
    for it in salinan:
        it["harga"] += tambah
    return salinan`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "naikkan_harga_aman",
        testCalls: [
          [[{ nama: "Kopi", harga: 8000 }, { nama: "Teh", harga: 10000 }], 2000],
          [[{ nama: "Roti", harga: 15000 }], 500],
        ],
      },
      expectedOrderMatters: true,
      mustPreserveInputs: true,
      requiredConstructs: ["import:copy", "call:deepcopy", "hasFunctionDef"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["nama", "harga"],
    logicDisplay: "salinan = copy.deepcopy(items)  # memutus referensi bersarang",
    construct: "copy.deepcopy() non-aliasing",
    hint1: "`items.copy()` (shallow copy) tetap berbagi objek `dict` yang sama di memori!",
    hint2: "Gunakan `copy.deepcopy(items)` sebelum mengubah `it['harga']`.",
    hint3: "Struktur: salinan = copy.deepcopy(items); for it in salinan: it['harga'] += tambah; return salinan",
    pitfall: "Shallow copy `items.copy()` atau `items[:]` memicu mutasi diam-diam pada dict asli (D3).",
    usecase: "Simulasi skenario kenaikan harga katalog tanpa menimpa data produksi.",
    deepEquation: "b = a.copy()  ⇒  b[0] is a[0] (True!)   |   deepcopy(a)[0] is a[0] (False!)",
    deepConcept: "Di Python, variabel menyimpan referensi objek di heap. Shallow copy hanya menyalin wadah luar (list); dict di dalamnya tetap menunjuk ke alamat `id()` yang sama sehingga modifikasi bocor ke input.",
    deepBad: "salinan = items.copy()\nfor it in salinan: it['harga'] += tambah  # input rusak!",
    deepGood: "salinan = copy.deepcopy(items)\nfor it in salinan: it['harga'] += tambah",
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.0,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.5,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.memory_aliasing", "py.deepcopy", "py.late_binding"],
    estimatedMinutes: 6,
    tags: ["Tier 5", "Memori", "deepcopy"],
  },
  dasarNote: "Dasar: memutus aliasing bersarang dengan `copy.deepcopy()`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: memperbaiki late-binding closure trap dengan default argument.",
      title: "Fix Late-Binding Closure di Loop",
      subtitle: "Tangkap nilai faktor pengali saat lambda dibuat, bukan saat dipanggil.",
      brief:
        "Buat list fungsi `pengali = [lambda x, k=k: x * k for k in (1, 2, 3)]` (gunakan default arg `k=k` agar tidak semua mengikat `k=3`). Simpan `[f(10) for f in pengali]` ke `hasil_closure` (harus `[10, 20, 30]`).",
      starterCode: `pengali = []\nhasil_closure = []`,
      refCode: `pengali = [lambda x, k=k: x * k for k in (1, 2, 3)]
hasil_closure = [f(10) for f in pengali]`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_closure" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasComprehension"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "[lambda x, k=k: x * k for k in (1, 2, 3)]",
      construct: "closure early-binding k=k",
      hint1: "Jika menulis `[lambda x: x * k for k in (1, 2, 3)]`, semuanya mengembalikan `30`.",
      hint2: "Ikat nilai `k` saat definisi memakai parameter default `k=k`.",
      hint3: "Struktur: pengali = [lambda x, k=k: x * k for k in (1, 2, 3)]",
      pitfall: "Python mengevaluasi variabel bebas closure saat fungsi DIPANGGIL, bukan saat dibuat.",
      usecase: "Membuat callback/handler dinamis di UI atau aturan validasi berbasis loop.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: membedakan identitas objek `is` vs kesetaraan nilai `==`.",
      title: "Identitas (is) vs Kesetaraan (==)",
      subtitle: "Verifikasi apakah salinan list adalah objek heap terpisah namun bernilai sama.",
      brief:
        "Diberikan `asli = [10, 20, 30]`, buat `alias = asli` dan `salinan = list(asli)`. Simpan dict `cek_memori` berisi `alias_sama_objek` (`alias is asli`), `salinan_sama_nilai` (`salinan == asli`), dan `salinan_bukan_alias` (`salinan is not asli`).",
      starterCode: `asli = [10, 20, 30]\ncek_memori = {}`,
      refCode: `asli = [10, 20, 30]
alias = asli
salinan = list(asli)
cek_memori = {
    "alias_sama_objek": alias is asli,
    "salinan_sama_nilai": salinan == asli,
    "salinan_bukan_alias": salinan is not asli,
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "cek_memori" },
        expectedOrderMatters: true,
        requiredConstructs: [],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["id"],
      logicDisplay: "is (alamat id())  vs  == (isi nilai)",
      construct: "is / is not vs ==",
      hint1: "Operator `is` membandingkan alamat memori (`id()`), bukan isi list.",
      hint2: "Buat `salinan = list(asli)` agar menunjuk ke objek baru.",
      hint3: "Struktur: {'alias_sama_objek': alias is asli, 'salinan_sama_nilai': salinan == asli, 'salinan_bukan_alias': salinan is not asli}",
      pitfall: "Membandingkan string/angka besar memakai `is` tidak bisa diandalkan; gunakan `==` untuk nilai.",
      usecase: "Debugging bug referensi memori di aplikasi stateful.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: deepcopy pada struktur nested event JSON.",
      title: "Patch Payload JSON Tanpa Mutasi Sumber",
      subtitle: "Ubah field nested di salinan deepcopy event_aplikasi tanpa merusak data asli.",
      brief:
        "Salin `event_aplikasi` memakai `copy.deepcopy`. Pada tiap event yang memiliki kunci `\"total\"` di `payload`, naikkan sebesar 10% (`int(total * 1.1)`). Simpan ke `event_baru`.",
      datasetId: "json-events",
      starterCode: `import copy\nevent_baru = []`,
      refCode: `import copy

event_baru = copy.deepcopy(event_aplikasi)
for ev in event_baru:
    if "total" in ev["payload"]:
        ev["payload"]["total"] = int(ev["payload"]["total"] * 1.1)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "event_baru" },
        expectedOrderMatters: true,
        mustPreserveInputs: true,
        requiredConstructs: ["import:copy", "call:deepcopy"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "event_aplikasi",
      targetColumns: ["payload"],
      logicDisplay: "copy.deepcopy(event_aplikasi) → patch nested payload",
      construct: "deepcopy nested dict",
      hint1: "Panggil `copy.deepcopy(event_aplikasi)` sebelum loop modifikasi.",
      hint2: "Periksa `if 'total' in ev['payload']:` sebelum menaikkan nilai.",
      hint3: "Struktur: ev['payload']['total'] = int(ev['payload']['total'] * 1.1)",
      pitfall: "Menggunakan `list(event_aplikasi)` tetap memutasi `event_aplikasi` asli (gagal D3).",
      usecase: "Transformasi payload webhook immutably di pipeline streaming.",
    },
  ],
  dynamic: {
    note: "Skenario deepcopy dinamis ({{seedTag}}) menambah harga Rp {{tambah}}.",
    title: "Naikkan Harga Aman +{{tambah}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Jalankan `naikkan_harga_aman(produk_warung, {{tambah}})` dengan `copy.deepcopy` dan simpan ke `hasil_harga`.",
    construct: "copy.deepcopy()",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Jangan memutasi `produk_warung` asli (gunakan `deepcopy`).",
    usecase: "Simulasi penyesuaian harga massal aman.",
    hint1: "Panggil `copy.deepcopy(items)` di dalam fungsi.",
    hint2: "Tambahkan `{{tambah}}` pada setiap `it['harga']` di salinan.",
    hint3: "Struktur: salinan = copy.deepcopy(items); ...; return salinan",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m54:${seed}`));
      const tambah = [500, 1000, 2000][Math.floor(rng() * 3)];
      return {
        params: { tambah },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `import copy\ndef naikkan_harga_aman(items, tambah):\n    return []\nhasil_harga = naikkan_harga_aman(produk_warung, ${tambah})`,
        refCode: `import copy

def naikkan_harga_aman(items, tambah):
    salinan = copy.deepcopy(items)
    for it in salinan:
        it["harga"] += tambah
    return salinan

hasil_harga = naikkan_harga_aman(produk_warung, ${tambah})`,
        logicDisplay: `tambah = ${tambah}`,
      };
    },
  },
};
