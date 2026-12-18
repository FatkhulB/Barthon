import type { DatasetSpec } from "@/lib/python";

export const kafePosDataset: DatasetSpec = {
  id: "kafe-pos",
  title: "Kafe Nusantara — Cabang, Menu & Pesanan POS",
  requiresPandas: false,
  setupCode: `
cabang_kafe = [
    {"id": 1, "kode_cabang": "JKT-01", "nama_cabang": "Kafe Nusantara Kemang", "kota": "Jakarta"},
    {"id": 2, "kode_cabang": "BDG-01", "nama_cabang": "Kafe Nusantara Dago", "kota": "Bandung"},
    {"id": 3, "kode_cabang": "SBY-01", "nama_cabang": "Kafe Nusantara Darmo", "kota": "Surabaya"},
]

menu_kafe = [
    {"id": 1, "kode_menu": "KF-01", "nama_menu": "Kopi Susu Gula Aren", "kategori": "Kopi", "harga_jual": 25000, "hpp": 9000, "tersedia": True},
    {"id": 2, "kode_menu": "KF-02", "nama_menu": "Americano Panas", "kategori": "Kopi", "harga_jual": 22000, "hpp": 7000, "tersedia": True},
    {"id": 3, "kode_menu": "KF-03", "nama_menu": "Matcha Latte", "kategori": "Non-Kopi", "harga_jual": 30000, "hpp": 12500, "tersedia": True},
    {"id": 4, "kode_menu": "KF-04", "nama_menu": "Cold Brew Single Origin", "kategori": "Kopi", "harga_jual": 38000, "hpp": 15000, "tersedia": True},
    {"id": 5, "kode_menu": "KF-05", "nama_menu": "Croissant Butter", "kategori": "Pastry", "harga_jual": 24000, "hpp": 10000, "tersedia": True},
    {"id": 6, "kode_menu": "KF-06", "nama_menu": "Cokelat Hazelnut", "kategori": "Non-Kopi", "harga_jual": 32000, "hpp": 13000, "tersedia": True},
    {"id": 7, "kode_menu": "KF-07", "nama_menu": "Seasonal Berry Tea", "kategori": "Non-Kopi", "harga_jual": 28000, "hpp": 11000, "tersedia": False},
]

pesanan_kafe = [
    {"id": 1, "kode_pesanan": "ORD-001", "cabang_id": 1, "menu_id": 1, "tanggal": "2026-11-01", "qty": 4, "harga_satuan": 25000, "diskon_unit": 2000, "status": "Lunas", "kode_promo": "PAGI10"},
    {"id": 2, "kode_pesanan": "ORD-002", "cabang_id": 1, "menu_id": 3, "tanggal": "2026-11-01", "qty": 2, "harga_satuan": 30000, "diskon_unit": 0, "status": "Lunas", "kode_promo": None},
    {"id": 3, "kode_pesanan": "ORD-003", "cabang_id": 2, "menu_id": 5, "tanggal": "2026-11-02", "qty": 6, "harga_satuan": 24000, "diskon_unit": 3000, "status": "Lunas", "kode_promo": "SNACK3"},
    {"id": 4, "kode_pesanan": "ORD-004", "cabang_id": 2, "menu_id": 4, "tanggal": "2026-11-02", "qty": 3, "harga_satuan": 38000, "diskon_unit": 0, "status": "Lunas", "kode_promo": None},
    {"id": 5, "kode_pesanan": "ORD-005", "cabang_id": 3, "menu_id": 2, "tanggal": "2026-11-03", "qty": 5, "harga_satuan": 22000, "diskon_unit": 1000, "status": "Lunas", "kode_promo": "HEMAT"},
    {"id": 6, "kode_pesanan": "ORD-006", "cabang_id": 3, "menu_id": 6, "tanggal": "2026-11-03", "qty": 2, "harga_satuan": 32000, "diskon_unit": 0, "status": "Batal", "kode_promo": None},
    {"id": 7, "kode_pesanan": "ORD-007", "cabang_id": 1, "menu_id": 1, "tanggal": "2026-11-04", "qty": 7, "harga_satuan": 25000, "diskon_unit": 2500, "status": "Lunas", "kode_promo": "MEMBER"},
]
`.trim(),
  tables: [],
  variables: [
    { name: "cabang_kafe", type: "list[dict]" },
    { name: "menu_kafe", type: "list[dict]" },
    { name: "pesanan_kafe", type: "list[dict]" },
  ],
};
