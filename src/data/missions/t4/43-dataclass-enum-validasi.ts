import { hashSeed, mulberry32 } from "@/lib/python";
import {
  buildMutatedListDataset,
  type CompactMissionBundle,
} from "../bundle-builder";

export const t4m43Bundle: CompactMissionBundle = {
  def: {
    id: "t4-43-dataclass-enum-validasi",
    tier: 4,
    moduleCode: "4.3",
    datasetId: "toko-retail",
    title: "Pemodelan Domain dengan @dataclass & Enum",
    subtitle: "Gunakan @dataclass(frozen=True) untuk memodelkan SKU yang immutable dan bertipe jelas.",
    brief:
      "Definisikan `@dataclass(frozen=True)` bernama `SkuItem` dengan field `sku: str`, `harga_jual: int`, dan `harga_beli: int`, serta properti/method `margin(self)` yang mengembalikan `harga_jual - harga_beli`. Bangun list `hasil_sku` berisi dict `{\"sku\": item.sku, \"margin\": item.margin()}` dari `sku_retail` (urut `sku` naik).",
    starterCode: `from dataclasses import dataclass\n# definisikan @dataclass(frozen=True) SkuItem\nhasil_sku = []`,
    refCode: `from dataclasses import dataclass

@dataclass(frozen=True)
class SkuItem:
    sku: str
    harga_jual: int
    harga_beli: int

    def margin(self) -> int:
        return self.harga_jual - self.harga_beli

items = [
    SkuItem(sku=s["sku"], harga_jual=s["harga_jual"], harga_beli=s["harga_beli"])
    for s in sorted(sku_retail, key=lambda x: x["sku"])
]
hasil_sku = [{"sku": item.sku, "margin": item.margin()} for item in items]`,
    gradingSpec: {
      checkTarget: { kind: "variable", name: "hasil_sku" },
      expectedOrderMatters: true,
      requiredConstructs: ["import:dataclasses", "hasClassDef", "hasDecorator"],
      forbiddenConstructs: [],
      hiddenSeeds: ["extra_rows", "shuffle_order"],
      targetAttempts: 3,
    },
    targetDatasetVar: "sku_retail",
    targetColumns: ["sku", "harga_jual", "harga_beli"],
    logicDisplay: "@dataclass(frozen=True) class SkuItem: ...",
    construct: "@dataclass(frozen=True)",
    hint1: "Impor `dataclass` dari modul `dataclasses` dan tambahkan `@dataclass(frozen=True)`.",
    hint2: "Definisikan field bertipe serta method `margin(self)` di dalam class `SkuItem`.",
    hint3: "Struktur: @dataclass(frozen=True) class SkuItem: sku: str; ...; def margin(self): return ...",
    pitfall: "Tanpa `@dataclass`, Anda harus menulis `__init__`, `__repr__`, dan `__eq__` secara manual.",
    usecase: "DTO/entitas domain immutable pada sistem ERP dan API backend.",
    deepEquation: "@dataclass(frozen=True)  →  __init__ + __repr__ + __eq__ + immutable",
    deepConcept: "`dataclass` memangkas boilerplate pemodelan data di Python. Menambahkan `frozen=True` membuat instance tidak bisa diubah setelah dibuat sehingga aman dipakai sebagai kunci dict/set.",
    deepBad: "item = {'sku': 'ELK-101', 'hargaa': 550000}  # typo kunci tak terdeteksi!",
    deepGood: "@dataclass(frozen=True)\nclass SkuItem:\n    sku: str\n    harga_jual: int\n    harga_beli: int",
    skillWeights: {
      corePython: 0.4,
      dataCleaning: 0.05,
      pandasAnalytics: 0.0,
      architecturePerformance: 0.4,
      speedShortcuts: 0.05,
      automationEtl: 0.1,
    },
    conceptKeys: ["py.dataclass", "py.frozen_immutable", "py.enum_domain"],
    estimatedMinutes: 6,
    tags: ["Tier 4", "dataclass", "OOP"],
  },
  dasarNote: "Dasar: `@dataclass(frozen=True)` dengan method domain `margin()`.",
  branches: [
    {
      branchIndex: 2,
      difficultyLabel: "Variasi",
      note: "Variasi: field(default_factory=list) untuk menghindari shared mutable field.",
      title: "Dataclass dengan field(default_factory=list)",
      subtitle: "Simpan koleksi tag per produk tanpa berbagi list antar instance.",
      brief:
        "Definisikan `@dataclass` bernama `Keranjang` dengan `pemilik: str` dan `items: list = field(default_factory=list)`. Buat dua instance (`\"Sari\"` dan `\"Budi\"`), tambahkan `\"Kopi\"` ke `Sari` saja, lalu simpan `{\"sari\": k1.items, \"budi\": k2.items}` ke `hasil_keranjang`.",
      starterCode: `from dataclasses import dataclass, field\nhasil_keranjang = {}`,
      refCode: `from dataclasses import dataclass, field

@dataclass
class Keranjang:
    pemilik: str
    items: list = field(default_factory=list)

k1 = Keranjang("Sari")
k2 = Keranjang("Budi")
k1.items.append("Kopi")
hasil_keranjang = {"sari": k1.items, "budi": k2.items}`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "hasil_keranjang" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:dataclasses", "hasClassDef", "hasDecorator", "call:field"],
        forbiddenConstructs: [],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["sku"],
      logicDisplay: "items: list = field(default_factory=list)",
      construct: "dataclass field(default_factory=list)",
      hint1: "Python menolak `items: list = []` langsung di dataclass; gunakan `field(default_factory=list)`.",
      hint2: "Tambahkan `'Kopi'` hanya ke `k1.items`, pastikan `k2.items` tetap kosong `[]`.",
      hint3: "Struktur: items: list = field(default_factory=list)",
      pitfall: "Default mutable tanpa `default_factory` akan mencemari semua instance.",
      usecase: "Struktur keranjang belanja dan log event per sesi user.",
    },
    {
      branchIndex: 3,
      difficultyLabel: "Kompleks",
      note: "Kompleks: validasi domain di __post_init__.",
      title: "Validasi Harga di __post_init__",
      subtitle: "Tolak nilai negatif pada dataclass memakai __post_init__ dan ValueError.",
      brief:
        "Definisikan `@dataclass(frozen=True)` bernama `BarisOrder` dengan `qty: int` dan `harga: int`. Di `__post_init__`, lempar `ValueError` jika `qty <= 0` atau `harga < 0`. Hitung total valid menggunakan fungsi `buat_total(qty, harga)` (kembalikan `None` jika `ValueError`).",
      starterCode: `from dataclasses import dataclass\ndef buat_total(qty, harga):\n    return None`,
      refCode: `from dataclasses import dataclass

@dataclass(frozen=True)
class BarisOrder:
    qty: int
    harga: int

    def __post_init__(self):
        if self.qty <= 0 or self.harga < 0:
            raise ValueError("Invalid order line")

def buat_total(qty, harga):
    try:
        item = BarisOrder(qty, harga)
        return item.qty * item.harga
    except ValueError:
        return None`,
      gradingSpec: {
        checkTarget: {
          kind: "callable",
          name: "buat_total",
          testCalls: [
            [3, 10000],
            [0, 10000],
            [2, -500],
            [5, 0],
          ],
        },
        expectedOrderMatters: true,
        requiredConstructs: ["import:dataclasses", "hasClassDef", "hasDecorator", "hasTryExcept"],
        forbiddenConstructs: ["hasBareExcept"],
        hiddenSeeds: ["shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "sku_retail",
      targetColumns: ["harga_jual"],
      logicDisplay: "def __post_init__(self): if self.qty <= 0: raise ValueError(...)",
      construct: "dataclass __post_init__ guard",
      hint1: "Letakkan validasi `self.qty <= 0 or self.harga < 0` di dalam `__post_init__`.",
      hint2: "Tangkap `ValueError` secara spesifik di `buat_total`.",
      hint3: "Struktur: try: item = BarisOrder(qty, harga); return item.qty * item.harga except ValueError: return None",
      pitfall: "Jangan lupa mengimpor `dataclass` dan memberi `@dataclass(frozen=True)`.",
      usecase: "Memastikan objek transaksi yang invalid tidak pernah beredar di sistem.",
    },
    {
      branchIndex: 4,
      difficultyLabel: "Mastery",
      note: "Mastery: menggabungkan Enum dengan dataclass untuk status pesanan.",
      title: "Enum Status Pesanan + Dataclass",
      subtitle: "Gunakan Enum untuk menghilangkan magic string pada status pesanan kafe.",
      brief:
        "Buat `Enum` bernama `StatusOrder` dengan `LUNAS = \"Lunas\"` dan `BATAL = \"Batal\"`. Iterasi `pesanan_kafe`, konversi status ke `StatusOrder(o[\"status\"])`, dan simpan jumlah pesanan `StatusOrder.LUNAS` ke `jumlah_lunas`.",
      datasetId: "kafe-pos",
      starterCode: `from enum import Enum\njumlah_lunas = 0`,
      refCode: `from enum import Enum

class StatusOrder(Enum):
    LUNAS = "Lunas"
    BATAL = "Batal"

jumlah_lunas = sum(
    1 for o in pesanan_kafe if StatusOrder(o["status"]) is StatusOrder.LUNAS
)`,
      gradingSpec: {
        checkTarget: { kind: "variable", name: "jumlah_lunas" },
        expectedOrderMatters: true,
        requiredConstructs: ["import:enum", "hasClassDef"],
        forbiddenConstructs: [],
        hiddenSeeds: ["extra_rows", "shuffle_order"],
        targetAttempts: 3,
      },
      targetDatasetVar: "pesanan_kafe",
      targetColumns: ["status"],
      logicDisplay: "StatusOrder(o['status']) is StatusOrder.LUNAS",
      construct: "Enum domain status",
      hint1: "Definisikan `class StatusOrder(Enum):` dengan anggota `LUNAS = 'Lunas'` dan `BATAL = 'Batal'`.",
      hint2: "Bandingkan anggota Enum memakai operator `is`.",
      hint3: "Struktur: sum(1 for o in pesanan_kafe if StatusOrder(o['status']) is StatusOrder.LUNAS)",
      pitfall: "Salah ketik string status langsung gagal saat dipetakan ke `StatusOrder(...)`.",
      usecase: "Menghindari typo status transaksi di seluruh microservice.",
    },
  ],
  dynamic: {
    note: "Skenario dataclass dinamis ({{seedTag}}) menghitung margin × {{qty}} unit.",
    title: "Dataclass Margin × {{qty}} (Dinamis #{{seedTag}})",
    brief:
      "Dataset retail diacak ({{seedTag}}). Gunakan `@dataclass(frozen=True) class SkuItem` dengan method `margin()` lalu simpan `{\"sku\": ..., \"margin\": item.margin() * {{qty}}}` ke `hasil_sku` (urut `sku`).",
    construct: "@dataclass(frozen=True)",
    targetDatasetVar: "sku_retail",
    targetColumns: ["sku", "harga_jual", "harga_beli"],
    pitfall: "Kalikan `item.margin()` dengan `{{qty}}`.",
    usecase: "Simulasi total margin batch pembelian.",
    hint1: "Gunakan `@dataclass(frozen=True)` pada `SkuItem`.",
    hint2: "Urutkan berdasarkan `sku` naik lalu kalikan `margin()` dengan `{{qty}}`.",
    hint3: "Struktur: 'margin': item.margin() * {{qty}}",
    buildVariant: (seed, baseDataset) => {
      const rng = mulberry32(hashSeed(`m43:${seed}`));
      const qty = 1 + Math.floor(rng() * 5);
      return {
        params: { qty },
        datasetOverride: buildMutatedListDataset(baseDataset, seed),
        starterCode: `from dataclasses import dataclass\nhasil_sku = []`,
        refCode: `from dataclasses import dataclass

@dataclass(frozen=True)
class SkuItem:
    sku: str
    harga_jual: int
    harga_beli: int

    def margin(self) -> int:
        return self.harga_jual - self.harga_beli

items = [
    SkuItem(sku=s["sku"], harga_jual=s["harga_jual"], harga_beli=s["harga_beli"])
    for s in sorted(sku_retail, key=lambda x: x["sku"])
]
hasil_sku = [{"sku": item.sku, "margin": item.margin() * ${qty}} for item in items]`,
        logicDisplay: `margin() * ${qty}`,
      };
    },
  },
};
