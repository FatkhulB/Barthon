import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t4m45Bundle: CompactMissionBundle = {
  def: {
    id: "t4-45-rekursi-hirarki-cycle",
    tier: 4,
    moduleCode: "4.5",
    datasetId: "org-hierarchy",
    title: "Rekursi & Penelusuran Hirarki (Cycle Guard)",
    subtitle: "Telusuri struktur organisasi bertingkat secara rekursif dengan penjaga siklus visited: set.",
    brief:
      "Tulis fungsi `rantai_atasan(rows, target_id)` yang mengembalikan list ID dari `target_id` naik ke puncak (`atasan_id is None`). Gunakan rekursi dengan `visited: set` agar tidak terjadi `RecursionError` bila ada siklus pada data.",
    starterCode: `def rantai_atasan(rows, target_id):\n    return []`,
    refCode: `def rantai_atasan(rows, target_id):
    parent_map = {r["id"]: r["atasan_id"] for r in rows}
    def _walk(cur, visited):
        if cur is None or cur in visited or cur not in parent_map:
            return []
        visited.add(cur)
        return [cur] + _walk(parent_map[cur], visited)
    return _walk(target_id, set())`,
    gradingSpec: {
      checkTarget: {
        kind: "callable",
        name: "rantai_atasan",
        testCalls: [
          [
            [
              { id: 1, atasan_id: null },
              { id: 2, atasan_id: 1 },
              { id: 4, atasan_id: 2 },
              { id: 5, atasan_id: 4 },
            ],
            5,
          ],
          [
            [
              { id: 1, atasan_id: 2 },
              { id: 2, atasan_id: 1 },
            ],
            1,
          ],
          [[{ id: 1, atasan_id: null }], 1],
        ],
      },
      expectedOrderMatters: true,
      requiredConstructs: ["hasFunctionDef"],
      forbiddenConstructs: ["hasEqNone"],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "pegawai_struktur",
    targetColumns: ["id", "atasan_id"],
    logicDisplay: "if cur is None or cur in visited: return []",
    construct: "recursion + visited set cycle guard",
    hint1: "Buat peta `id -> atasan_id` agar lookup setiap tingkat berjalan O(1).",
    hint2: "Sertakan `visited: set` di helper rekursif dan berhenti saat `cur is None or cur in visited`.",
    hint3: "Struktur: if cur is None or cur in visited: return []; visited.add(cur); return [cur] + _walk(parent_map[cur], visited)",
    pitfall: "Tanpa *cycle guard* `visited`, data siklik `A -> B -> A` langsung meledak menjadi `RecursionError`!",
    usecase: "Penelusuran bagan organisasi, kategori bertingkat, dan Bill of Materials (BOM).",
    deepEquation: "walk(u, V) = [] if u ∈ V else [u] + walk(parent[u], V ∪ {u})",
    deepConcept: "Rekursi sangat alami untuk struktur pohon. Namun pada data bisnis nyata yang bisa rusak (siklus), himpunan `visited` adalah sabuk pengaman wajib agar penelusuran selalu berakhir.",
    deepBad: "def walk(cur): return [cur] + walk(parent[cur])  # infinite loop pada siklus!",
    deepGood: "if cur is None or cur in visited: return []\nvisited.add(cur)",
    skillWeights: {
      corePython: 0.45,
      dataCleaning: 0.05,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.35,
      speedShortcuts: 0.05,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.recursion_tree", "py.cycle_guard", "py.hierarchy_walk"],
    estimatedMinutes: 7,
    tags: ["Tier 4", "Rekursi", "Hirarki"],
  },
  dasarNote: "Dasar: penelusuran rantai atasan rekursif dengan `visited: set`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: menyusun path breadcrumb kategori produk.",
      title: "Breadcrumb Path Kategori Bertingkat",
      subtitle: "Bangun string jalur 'Elektronik > Komputer > Laptop' secara rekursif.",
      brief:
        "Dari `kategori_hierarki`, tulis rekursi dengan *cycle guard* untuk membuat `path_kategori` berupa dict `id -> \"Induk > ... > Anak\"`.",
      starterCode: `path_kategori = {}`,
      refCode: `by_id = {k["id"]: k for k in kategori_hierarki}
def _path(kid, visited):
    if kid not in by_id or kid in visited:
        return []
    visited.add(kid)
    node = by_id[kid]
    if node["induk_id"] is None:
        return [node["nama_kategori"]]
    return _path(node["induk_id"], visited) + [node["nama_kategori"]]

path_kategori = {k["id"]: " > ".join(_path(k["id"], set())) for k in kategori_hierarki}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "path_kategori" },
        expectedOrderMatters: false,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "kategori_hierarki",
      targetColumns: ["id", "nama_kategori", "induk_id"],
      logicDisplay: 'path(id) = path(induk) + " > " + nama',
      construct: "recursive breadcrumb + visited",
      hint1: "Buat dict `by_id` dari `kategori_hierarki`.",
      hint2: "Sertakan `visited = set()` di tiap panggilan dan gabung hasil dengan `' > '.join(...)`.",
      hint3: "Struktur: _path(node['induk_id'], visited) + [node['nama_kategori']]",
      pitfall: "Berbagi satu objek `visited` antar kategori berbeda akan menghentikan traversal lebih awal!",
      usecase: "Navigasi breadcrumb kategori e-commerce.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: menghitung kedalaman (level) setiap pegawai dari CEO.",
      title: "Level Jabatan Pegawai (Depth from Root)",
      subtitle: "Hitung kedalaman setiap pegawai di struktur organisasi (CEO = 0).",
      brief:
        "Dari `pegawai_struktur`, hitung `level_pegawai` berupa dict `nama -> kedalaman` (atasan `None` berarti level `0`, bawahan langsung `1`, dst.) menggunakan rekursi dengan *cycle guard*.",
      starterCode: `level_pegawai = {}`,
      refCode: `parent_map = {p["id"]: p["atasan_id"] for p in pegawai_struktur}
def _depth(pid, visited):
    if pid is None or pid in visited or pid not in parent_map:
        return -1
    parent = parent_map[pid]
    if parent is None:
        return 0
    visited.add(pid)
    return 1 + _depth(parent, visited)

level_pegawai = {p["nama"]: _depth(p["id"], set()) for p in pegawai_struktur}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "level_pegawai" },
        expectedOrderMatters: false,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pegawai_struktur",
      targetColumns: ["id", "nama", "atasan_id"],
      logicDisplay: "depth(root) = 0  |  depth(u) = 1 + depth(parent[u])",
      construct: "recursive depth + cycle guard",
      hint1: "Base case: jika `parent is None`, kembalikan `0`.",
      hint2: "Tambahkan `pid` ke `visited` sebelum memanggil `_depth(parent, visited)`.",
      hint3: "Struktur: if parent is None: return 0; visited.add(pid); return 1 + _depth(parent, visited)",
      pitfall: "Jangan lupa mengoper `set()` baru di setiap pemanggilan awal.",
      usecase: "Audit rentang kendali dan kedalaman organisasi perusahaan.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: menghitung total anggaran gaji subtree per manajer.",
      title: "Roll-Up Anggaran Gaji Subtree",
      subtitle: "Jumlahkan gaji seorang pegawai beserta seluruh bawahannya langsung maupun tidak langsung.",
      brief:
        "Tulis fungsi `total_gaji_subtree(rows, root_id)` yang menjumlahkan `gaji` pegawai `root_id` ditambah seluruh bawahan rekursifnya (dengan `visited: set` cycle guard). Hitung `anggaran_ceo = total_gaji_subtree(pegawai_struktur, 1)`.",
      starterCode: `def total_gaji_subtree(rows, root_id):\n    return 0\nanggaran_ceo = 0`,
      refCode: `def total_gaji_subtree(rows, root_id):
    gaji_map = {r["id"]: r["gaji"] for r in rows}
    children = {}
    for r in rows:
        p = r["atasan_id"]
        if p is not None:
            children.setdefault(p, []).append(r["id"])
    def _sum(uid, visited):
        if uid in visited or uid not in gaji_map:
            return 0
        visited.add(uid)
        return gaji_map[uid] + sum(_sum(cid, visited) for cid in children.get(uid, []))
    return _sum(root_id, set())

anggaran_ceo = total_gaji_subtree(pegawai_struktur, 1)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "anggaran_ceo" },
        expectedOrderMatters: true,
        requiredConstructs: ["hasFunctionDef"],
        forbiddenConstructs: ["hasEqNone"],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 4,
      },
      targetDatasetVar: "pegawai_struktur",
      targetColumns: ["id", "atasan_id", "gaji"],
      logicDisplay: "sum(u) = gaji[u] + Σ sum(anak)",
      construct: "tree roll-up recursion + visited",
      hint1: "Bangun adjacency list `children[parent_id] = [child_ids...]` terlebih dahulu.",
      hint2: "Gunakan `visited` agar tiap node dihitung tepat satu kali.",
      hint3: "Struktur: return gaji_map[uid] + sum(_sum(cid, visited) for cid in children.get(uid, []))",
      pitfall: "Tanpa adjacency list, pencarian bawahan per level jadi O(n²).",
      usecase: "Menghitung total biaya headcount per VP/divisi.",
    },
  ],
  dynamic: {
    note: "Skenario rekursi dinamis ({{seedTag}}) menelusuri dari ID pegawai {{startId}}.",
    title: "Rantai Atasan dari ID {{startId}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset organisasi diacak ({{seedTag}}). Jalankan fungsi rekursif `rantai_atasan(pegawai_struktur, {{startId}})` dengan `visited: set` dan simpan hasilnya ke `rantai_hasil`.",
    construct: "recursion + visited set",
    targetDatasetVar: "pegawai_struktur",
    targetColumns: ["id", "atasan_id"],
    pitfall: "Gunakan `startId = {{startId}}` dan jaga siklus dengan `visited`.",
    usecase: "Alur persetujuan berjenjang (approval chain) dinamis.",
    hint1: "Bangun `parent_map` dari `pegawai_struktur`.",
    hint2: "Mulai rekursi dari `{{startId}}` dengan `set()` kosong.",
    hint3: "Struktur: rantai_hasil = _walk({{startId}}, set())",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m45:${seed}`));
      const startId = [4, 5, 6][Math.floor(rng() * 3)];
      return {
        params: { startId },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `def rantai_atasan(rows, target_id):\n    return []\nrantai_hasil = []`,
        refCode: `def rantai_atasan(rows, target_id):
    parent_map = {r["id"]: r["atasan_id"] for r in rows}
    def _walk(cur, visited):
        if cur is None or cur in visited or cur not in parent_map:
            return []
        visited.add(cur)
        return [cur] + _walk(parent_map[cur], visited)
    return _walk(target_id, set())

rantai_hasil = rantai_atasan(pegawai_struktur, ${startId})`,
        logicDisplay: `rantai_atasan(pegawai_struktur, ${startId})`,
      };
    },
  },
};
