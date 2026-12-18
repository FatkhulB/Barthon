import type { DatasetSpec } from "@/lib/python";

export const warungKasDataset: DatasetSpec = {
  id: "warung-kas",
  title: "Warung Maju — Produk, Transaksi & Kas Harian",
  requiresPandas: false,
  setupCode: `
produk_warung = [
    {"id": 1, "kode": "WRG-01", "nama": "Kopi Tubruk", "kategori": "Minuman", "harga": 8000, "modal": 3500, "stok": 45, "aktif": True},
    {"id": 2, "kode": "WRG-02", "nama": "Es Teh Tarik", "kategori": "Minuman", "harga": 10000, "modal": 4000, "stok": 60, "aktif": True},
    {"id": 3, "kode": "WRG-03", "nama": "Matcha Susu", "kategori": "Minuman", "harga": 18000, "modal": 8500, "stok": 22, "aktif": True},
    {"id": 4, "kode": "WRG-04", "nama": "Roti Bakar Cokelat", "kategori": "Makanan", "harga": 16000, "modal": 7500, "stok": 18, "aktif": True},
    {"id": 5, "kode": "WRG-05", "nama": "Nasi Goreng Kampung", "kategori": "Makanan", "harga": 24000, "modal": 12000, "stok": 15, "aktif": True},
    {"id": 6, "kode": "WRG-06", "nama": "Pisang Goreng Krispi", "kategori": "Snack", "harga": 12000, "modal": 5000, "stok": 30, "aktif": True},
    {"id": 7, "kode": "WRG-07", "nama": "Tempe Mendoan", "kategori": "Snack", "harga": 9000, "modal": 3500, "stok": 40, "aktif": True},
    {"id": 8, "kode": "WRG-08", "nama": "Beras Pandan Wangi 5kg", "kategori": "Sembako", "harga": 74000, "modal": 63000, "stok": 12, "aktif": True},
    {"id": 9, "kode": "WRG-09", "nama": "Sirup Melon Klasik", "kategori": "Minuman", "harga": 14000, "modal": 9000, "stok": 0, "aktif": False},
]

transaksi_warung = [
    {"id": 1, "tanggal": "2026-11-01", "produk_id": 1, "qty": 3, "diskon_unit": 0, "metode_bayar": "Tunai", "kasir": "Sari", "catatan": "Pelanggan pagi"},
    {"id": 2, "tanggal": "2026-11-01", "produk_id": 4, "qty": 2, "diskon_unit": 1000, "metode_bayar": "QRIS", "kasir": "Sari", "catatan": None},
    {"id": 3, "tanggal": "2026-11-01", "produk_id": 6, "qty": 4, "diskon_unit": 0, "metode_bayar": "QRIS", "kasir": "Budi", "catatan": "Bungkus"},
    {"id": 4, "tanggal": "2026-11-02", "produk_id": 5, "qty": 2, "diskon_unit": 2000, "metode_bayar": "Transfer", "kasir": "Sari", "catatan": "Pesan antar"},
    {"id": 5, "tanggal": "2026-11-02", "produk_id": 2, "qty": 5, "diskon_unit": 0, "metode_bayar": "Tunai", "kasir": "Budi", "catatan": None},
    {"id": 6, "tanggal": "2026-11-02", "produk_id": 3, "qty": 3, "diskon_unit": 1500, "metode_bayar": "QRIS", "kasir": "Rina", "catatan": "Tanpa gula"},
    {"id": 7, "tanggal": "2026-11-03", "produk_id": 7, "qty": 6, "diskon_unit": 0, "metode_bayar": "Tunai", "kasir": "Rina", "catatan": "Acara rapat"},
    {"id": 8, "tanggal": "2026-11-03", "produk_id": 8, "qty": 1, "diskon_unit": 0, "metode_bayar": "Transfer", "kasir": "Sari", "catatan": None},
    {"id": 9, "tanggal": "2026-11-03", "produk_id": 1, "qty": 4, "diskon_unit": 500, "metode_bayar": "QRIS", "kasir": "Rina", "catatan": "Meja 3"},
    {"id": 10, "tanggal": "2026-11-04", "produk_id": 5, "qty": 3, "diskon_unit": 0, "metode_bayar": "QRIS", "kasir": "Budi", "catatan": "Makan di tempat"},
]

kas_harian = [
    {"id": 1, "tanggal": "2026-11-01", "omzet_tunai": 450000, "omzet_qris": 350000, "biaya_ops": 220000, "catatan": "Hari pembukaan November"},
    {"id": 2, "tanggal": "2026-11-02", "omzet_tunai": 520000, "omzet_qris": 410000, "biaya_ops": 240000, "catatan": None},
    {"id": 3, "tanggal": "2026-11-03", "omzet_tunai": 390000, "omzet_qris": 480000, "biaya_ops": 210000, "catatan": "Hujan sore"},
    {"id": 4, "tanggal": "2026-11-04", "omzet_tunai": 610000, "omzet_qris": 530000, "biaya_ops": 290000, "catatan": "Ramai jam makan siang"},
    {"id": 5, "tanggal": "2026-11-05", "omzet_tunai": 475000, "omzet_qris": 460000, "biaya_ops": 225000, "catatan": None},
    {"id": 6, "tanggal": "2026-11-06", "omzet_tunai": 690000, "omzet_qris": 620000, "biaya_ops": 310000, "catatan": "Jumat berkah"},
]
`.trim(),
  tables: [],
  variables: [
    { name: "produk_warung", type: "list[dict]" },
    { name: "transaksi_warung", type: "list[dict]" },
    { name: "kas_harian", type: "list[dict]" },
  ],
};
