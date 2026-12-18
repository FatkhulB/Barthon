import type { DatasetSpec } from "@/lib/python";

export const gudangStokDataset: DatasetSpec = {
  id: "gudang-stok",
  title: "Supply Chain & Gudang — Pemasok, Barang & Mutasi Stok",
  requiresPandas: false,
  setupCode: `
gudang = [
    {"id": 1, "kode_gudang": "GDG-JKT", "nama_gudang": "Gudang Utama Cakung", "kota": "Jakarta"},
    {"id": 2, "kode_gudang": "GDG-SBY", "nama_gudang": "Gudang Timur Rungkut", "kota": "Surabaya"},
]

pemasok = [
    {"id": 1, "nama_pemasok": "PT Cahaya Ekspres", "kota": "Jakarta", "telepon": "021-5551234"},
    {"id": 2, "nama_pemasok": "CV Nusantara Pack", "kota": "Bandung", "telepon": None},
    {"id": 3, "nama_pemasok": "PT Surya Distribusi", "kota": "Surabaya", "telepon": "031-8884321"},
]

barang_gudang = [
    {"id": 1, "kode_barang": "BRG-01", "nama_barang": "Kardus Packing Besar", "pemasok_id": 2, "gudang_id": 1, "stok_aktual": 120, "stok_minimum": 150, "harga_beli": 8500},
    {"id": 2, "kode_barang": "BRG-02", "nama_barang": "Bubble Wrap 50m", "pemasok_id": 1, "gudang_id": 1, "stok_aktual": 85, "stok_minimum": 40, "harga_beli": 62000},
    {"id": 3, "kode_barang": "BRG-03", "nama_barang": "Lakban Cokelat 48mm", "pemasok_id": 1, "gudang_id": 2, "stok_aktual": 30, "stok_minimum": 50, "harga_beli": 11000},
    {"id": 4, "kode_barang": "BRG-04", "nama_barang": "Plastik Polymailer 30x40", "pemasok_id": 3, "gudang_id": 2, "stok_aktual": 240, "stok_minimum": 100, "harga_beli": 18000},
]

mutasi_stok = [
    {"id": 1, "barang_id": 1, "tanggal": "2026-11-01", "tipe": "MASUK", "qty": 200, "keterangan": "Restock awal bulan"},
    {"id": 2, "barang_id": 1, "tanggal": "2026-11-02", "tipe": "KELUAR", "qty": 80, "keterangan": "Kirim cabang"},
    {"id": 3, "barang_id": 2, "tanggal": "2026-11-02", "tipe": "MASUK", "qty": 100, "keterangan": None},
    {"id": 4, "barang_id": 3, "tanggal": "2026-11-03", "tipe": "KELUAR", "qty": 20, "keterangan": "Pengemasan paket promo"},
    {"id": 5, "barang_id": 4, "tanggal": "2026-11-03", "tipe": "MASUK", "qty": 50, "keterangan": "Diskon 10% pemasok"},
    {"id": 6, "barang_id": 2, "tanggal": "2026-11-04", "tipe": "MASUK", "qty": 30, "keterangan": "Diskon 10rb tunai"},
]
`.trim(),
  tables: [],
  variables: [
    { name: "gudang", type: "list[dict]" },
    { name: "pemasok", type: "list[dict]" },
    { name: "barang_gudang", type: "list[dict]" },
    { name: "mutasi_stok", type: "list[dict]" },
  ],
};
