import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t5m51Bundle: CompactMissionBundle = {
  def: {
    id: "t5-51-oop-komposisi-protocol",
    tier: 5,
    moduleCode: "5.1",
    datasetId: "warung-kas",
    title: "OOP Bersih, Komposisi & typing.Protocol",
    subtitle: "Gunakan structural typing Protocol dan dependency injection tanpa pewarisan rapuh.",
    brief:
      "Definisikan `Protocol` bernama `StrategiDiskon` dengan method `hitung(self, nominal: int) -> int`. Buat implementasi `DiskonPersen(persen)` dan class `Kasir` yang menerima `strategi: StrategiDiskon` lewat `__init__` (*composition / DI*) dengan method `total_bayar(self, nominal)`. Hitung `hasil_kasir = Kasir(DiskonPersen(10)).total_bayar(200000)` (hasil `180000`).",
    starterCode: `from typing import Protocol\n# definisikan Protocol StrategiDiskon, DiskonPersen, dan Kasir\nhasil_kasir = 0`,
    refCode: `from typing import Protocol

class StrategiDiskon(Protocol):
    def hitung(self, nominal: int) -> int:
        ...

class DiskonPersen:
    def __init__(self, persen: int):
        self.persen = persen

    def hitung(self, nominal: int) -> int:
        return nominal * self.persen // 100

class Kasir:
    def __init__(self, strategi: StrategiDiskon):
        self.strategi = strategi

    def total_bayar(self, nominal: int) -> int:
        return nominal - self.strategi.hitung(nominal)

hasil_kasir = Kasir(DiskonPersen(10)).total_bayar(200000)`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "hasil_kasir" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:typing", "hasClassDef"],
      forbiddenConstructs: [],
      hiddenSeeds: ["shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    logicDisplay: "Kasir(strategi: StrategiDiskon)  →  composition + Protocol",
    construct: "typing.Protocol + composition DI",
    hint1: "Impor `Protocol` dari `typing` dan gunakan sebagai kontrak tanpa memaksa pewarisan.",
    hint2: "Suntikkan instance `DiskonPersen(10)` ke dalam `Kasir(...)` lewat `__init__`.",
    hint3: "Struktur: class Kasir: def __init__(self, strategi): self.strategi = strategi; def total_bayar(...): ...",
    pitfall: "Pewarisan mendalam (`class KasirPromo(Kasir)`) membuat variasi diskon sulit diuji terpisah.",
    usecase: "Arsitektur payment gateway dan strategi harga yang mudah di-mock dalam unit test.",
    deepEquation: "DI: Kasir ◆── StrategiDiskon (Protocol)  ◁── DiskonPersen",
    deepConcept: "Komposisi dengan `typing.Protocol` (*structural subtyping*) mengikuti prinsip *prefer composition over inheritance*. Kelas tidak perlu mewarisi base class berat cukup memenuhi bentuk method yang diharapkan.",
    deepBad: "class KasirDiskon10(Kasir): ...  # meledak jadi puluhan subclass!",
    deepGood: "class Kasir:\n    def __init__(self, strategi: StrategiDiskon): ...",
    skillWeights: {
      corePython: 0.35,
      dataCleaning: 0.0,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.55,
      speedShortcuts: 0.05,
      automationEtl: 0.05,
    },
    conceptKeys: ["py.protocol_typing", "py.composition_di", "py.clean_oop"],
    estimatedMinutes: 7,
    tags: ["Tier 5", "OOP", "Protocol"],
  },
  dasarNote: "Dasar: kontrak `typing.Protocol` dan dependency injection lewat komposisi.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: dua strategi berbeda (DiskonPersen & DiskonFlat).",
      title: "Tukar Strategi Diskon Tanpa Ubah Kasir",
      subtitle: "Pasangkan DiskonPersen dan DiskonFlat ke class Kasir yang sama.",
      brief:
        "Seperti misi dasar, tambahkan class `DiskonFlat(potongan)` yang juga memenuhi `StrategiDiskon`. Hitung `hasil_banding = {\"persen\": Kasir(DiskonPersen(10)).total_bayar(150000), \"flat\": Kasir(DiskonFlat(20000)).total_bayar(150000)}`.",
      starterCode: `from typing import Protocol\nhasil_banding = {}`,
      refCode: `from typing import Protocol

class StrategiDiskon(Protocol):
    def hitung(self, nominal: int) -> int:
        ...

class DiskonPersen:
    def __init__(self, persen: int):
        self.persen = persen

    def hitung(self, nominal: int) -> int:
        return nominal * self.persen // 100

class DiskonFlat:
    def __init__(self, potongan: int):
        self.potongan = potongan

    def hitung(self, nominal: int) -> int:
        return min(nominal, self.potongan)

class Kasir:
    def __init__(self, strategi: StrategiDiskon):
        self.strategi = strategi

    def total_bayar(self, nominal: int) -> int:
        return nominal - self.strategi.hitung(nominal)

hasil_banding = {
    "persen": Kasir(DiskonPersen(10)).total_bayar(150000),
    "flat": Kasir(DiskonFlat(20000)).total_bayar(150000),
}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_banding" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:typing", "hasClassDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "Kasir(DiskonPersen)  vs  Kasir(DiskonFlat)",
      construct: "polymorphic Protocol strategies",
      hint1: "Buat `DiskonFlat` dengan method `hitung(self, nominal)` yang mengembalikan `min(nominal, self.potongan)`.",
      hint2: "Class `Kasir` tidak perlu diubah sama sekali saat strategi baru ditambahkan.",
      hint3: "Struktur: class DiskonFlat: def hitung(self, nominal): return min(nominal, self.potongan)",
      pitfall: "Tanpa `min(nominal, potongan)`, diskon flat melebihi harga bisa membuat total negatif.",
      usecase: "Open/Closed Principle untuk promo marketplace (voucher persen vs nominal).",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: Repository Protocol untuk sumber data yang dapat ditukar.",
      title: "Repository Pattern dengan Protocol",
      subtitle: "Pisahkan layanan agregasi dari sumber data memakai ProdukRepo Protocol.",
      brief:
        "Buat `ProdukRepo(Protocol)` dengan method `semua(self)`. Buat `RepoList(items)` dan `LayananHarga(repo)` dengan method `total_nilai_stok(self)` (`sum(p['harga']*p['stok'] ...)`). Simpan `nilai_stok = LayananHarga(RepoList(produk_warung)).total_nilai_stok()`.",
      starterCode: `from typing import Protocol\nnilai_stok = 0`,
      refCode: `from typing import Protocol

class ProdukRepo(Protocol):
    def semua(self) -> list[dict]:
        ...

class RepoList:
    def __init__(self, items: list[dict]):
        self._items = items

    def semua(self) -> list[dict]:
        return self._items

class LayananHarga:
    def __init__(self, repo: ProdukRepo):
        self._repo = repo

    def total_nilai_stok(self) -> int:
        return sum(p["harga"] * p["stok"] for p in self._repo.semua())

nilai_stok = LayananHarga(RepoList(produk_warung)).total_nilai_stok()`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "nilai_stok" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:typing", "hasClassDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga", "stok"],
      logicDisplay: "LayananHarga(repo: ProdukRepo).total_nilai_stok()",
      construct: "Repository Protocol + DI",
      hint1: "Buat `RepoList` yang membungkus `produk_warung` dan mengembalikan via `semua()`.",
      hint2: "Di `LayananHarga`, baca data hanya lewat `self._repo.semua()`.",
      hint3: "Struktur: class LayananHarga: def total_nilai_stok(self): return sum(p['harga'] * p['stok'] for p in self._repo.semua())",
      pitfall: "Mengakses global `produk_warung` di dalam `LayananHarga` melanggar injeksi dependensi.",
      usecase: "Memisahkan logika bisnis dari SQL/CSV/API agar mudah diuji dengan fake in-memory.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: pipeline transformasi composable menggunakan list callable.",
      title: "Komposisi Pipeline Step Berbasis Class",
      subtitle: "Rangkai beberapa langkah transformasi harga berurutan dengan interface seragam.",
      brief:
        "Buat `Step(Protocol)` bermethod `terapkan(self, x: int) -> int`. Buat `DiskonStep(persen)` (`x * (100 - persen) // 100`) dan `PajakStep(persen)` (`x * (100 + persen) // 100`), serta fungsi `jalankan(nilai, steps)`. Hitung `akhir = jalankan(100000, [DiskonStep(10), PajakStep(11)])`.",
      starterCode: `from typing import Protocol\nakhir = 0`,
      refCode: `from typing import Protocol

class Step(Protocol):
    def terapkan(self, x: int) -> int:
        ...

class DiskonStep:
    def __init__(self, persen: int):
        self.persen = persen

    def terapkan(self, x: int) -> int:
        return x * (100 - self.persen) // 100

class PajakStep:
    def __init__(self, persen: int):
        self.persen = persen

    def terapkan(self, x: int) -> int:
        return x * (100 + self.persen) // 100

def jalankan(nilai: int, steps: list[Step]) -> int:
    cur = nilai
    for st in steps:
        cur = st.terapkan(cur)
    return cur

akhir = jalankan(100000, [DiskonStep(10), PajakStep(11)])`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "akhir" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:typing", "hasClassDef", "hasFunctionDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "produk_warung",
      targetColumns: ["harga"],
      logicDisplay: "cur = st.terapkan(cur) for st in [DiskonStep, PajakStep]",
      construct: "Protocol pipeline steps",
      hint1: "Buat kedua step memenuhi method `terapkan(self, x)`.",
      hint2: "Iterasi `steps` di fungsi `jalankan` sambil memperbarui `cur`.",
      hint3: "Struktur: for st in steps: cur = st.terapkan(cur); return cur",
      pitfall: "Mengurutkan pajak dulu lalu diskon berbeda bila memakai pembagian integer `//`.",
      usecase: "Middleware dan pricing engine modular di backend fintech.",
    },
  ],
  dynamic: {
    note: "Skenario Protocol dinamis ({{seedTag}}) dengan diskon {{pct}}%.",
    title: "Kasir Protocol Diskon {{pct}}% (Dinamis #{{seedTag}})",
    brief:
      "Dataset warung diacak ({{seedTag}}). Hitung `hasil_kasir = Kasir(DiskonPersen({{pct}})).total_bayar({{nominal}})` memakai `typing.Protocol`.",
    construct: "typing.Protocol + DI",
    targetDatasetVar: "produk_warung",
    targetColumns: ["harga"],
    pitfall: "Gunakan `persen={{pct}}` dan `nominal={{nominal}}`.",
    usecase: "Simulasi strategi promo modular.",
    hint1: "Definisikan `StrategiDiskon(Protocol)`, `DiskonPersen`, dan `Kasir`.",
    hint2: "Panggil `Kasir(DiskonPersen({{pct}})).total_bayar({{nominal}})`.",
    hint3: "Struktur: hasil_kasir = Kasir(DiskonPersen({{pct}})).total_bayar({{nominal}})",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m51:${seed}`));
      const pct = [5, 10, 15, 20][Math.floor(rng() * 4)];
      const nominal = [100000, 200000, 500000][Math.floor(rng() * 3)];
      return {
        params: { pct, nominal },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from typing import Protocol\nhasil_kasir = 0`,
        refCode: `from typing import Protocol

class StrategiDiskon(Protocol):
    def hitung(self, nominal: int) -> int:
        ...

class DiskonPersen:
    def __init__(self, persen: int):
        self.persen = persen

    def hitung(self, nominal: int) -> int:
        return nominal * self.persen // 100

class Kasir:
    def __init__(self, strategi: StrategiDiskon):
        self.strategi = strategi

    def total_bayar(self, nominal: int) -> int:
        return nominal - self.strategi.hitung(nominal)

hasil_kasir = Kasir(DiskonPersen(${pct})).total_bayar(${nominal})`,
        logicDisplay: `DiskonPersen(${pct}) pada ${nominal}`,
      };
    },
  },
};
