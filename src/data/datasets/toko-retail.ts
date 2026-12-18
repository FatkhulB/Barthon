import type { DatasetSpec } from "@/lib/python";

export const tokoRetailDataset: DatasetSpec = {
  id: "toko-retail",
  title: "Toko Retail Nusantara — Pelanggan, SKU, Faktur & Retur",
  requiresPandas: false,
  setupCode: `
pelanggan = [
    {"id": 1, "kode_pelanggan": "CUST-01", "nama": "Andi Pratama", "kota": "Jakarta", "segmen": "Retail"},
    {"id": 2, "kode_pelanggan": "CUST-02", "nama": "Bela Wijaya", "kota": "Bandung", "segmen": "Member"},
    {"id": 3, "kode_pelanggan": "CUST-03", "nama": "Cakra Santoso", "kota": None, "segmen": "Retail"},
    {"id": 4, "kode_pelanggan": "CUST-04", "nama": "Dina Kusuma", "kota": "Surabaya", "segmen": "Grosir"},
]

sku_retail = [
    {"id": 1, "sku": "ELK-101", "nama_barang": "Keyboard Mekanik TKL", "kategori": "Elektronik", "harga_jual": 550000, "harga_beli": 360000, "stok": 8, "status_arsip": False},
    {"id": 2, "sku": "ELK-102", "nama_barang": "Mouse Nirkabel Silent", "kategori": "Elektronik", "harga_jual": 185000, "harga_beli": 110000, "stok": 14, "status_arsip": False},
    {"id": 3, "sku": "AKS-201", "nama_barang": "Kabel USB-C Braided", "kategori": "Aksesoris", "harga_jual": 65000, "harga_beli": 28000, "stok": 9, "status_arsip": False},
    {"id": 4, "sku": "AKS-202", "nama_barang": "Stand Laptop Aluminium", "kategori": "Aksesoris", "harga_jual": 210000, "harga_beli": 125000, "stok": 5, "status_arsip": False},
    {"id": 5, "sku": "ATK-301", "nama_barang": "Kertas A4 80gsm Rim", "kategori": "ATK", "harga_jual": 52000, "harga_beli": 41000, "stok": 35, "status_arsip": False},
    {"id": 6, "sku": "ELK-999", "nama_barang": "Adaptor VGA Lama", "kategori": "Elektronik", "harga_jual": 95000, "harga_beli": 50000, "stok": 4, "status_arsip": True},
]

faktur_retail = [
    {"id": 1, "no_faktur": "INV-2026-01", "pelanggan_id": 1, "sku_id": 1, "tanggal": "2026-11-01", "qty": 2, "diskon_pct": 5.0, "catatan": "Kirim ekspres"},
    {"id": 2, "no_faktur": "INV-2026-02", "pelanggan_id": 2, "sku_id": 3, "tanggal": "2026-11-01", "qty": 5, "diskon_pct": 0.0, "catatan": None},
    {"id": 3, "no_faktur": "INV-2026-03", "pelanggan_id": 3, "sku_id": 2, "tanggal": "2026-11-02", "qty": 3, "diskon_pct": 10.0, "catatan": None},
    {"id": 4, "no_faktur": "INV-2026-04", "pelanggan_id": 4, "sku_id": 5, "tanggal": "2026-11-03", "qty": 10, "diskon_pct": 8.0, "catatan": "Grosir kantor"},
]

retur_retail = [
    {"id": 1, "faktur_id": 3, "sku_id": 2, "alasan": "Tombol macet", "qty_retur": 1},
    {"id": 2, "faktur_id": 2, "sku_id": None, "alasan": "Klaim administrasi", "qty_retur": 1},
]
`.trim(),
  tables: [],
  variables: [
    { name: "pelanggan", type: "list[dict]" },
    { name: "sku_retail", type: "list[dict]" },
    { name: "faktur_retail", type: "list[dict]" },
    { name: "retur_retail", type: "list[dict]" },
  ],
};
