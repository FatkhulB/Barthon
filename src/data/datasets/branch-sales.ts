import type { DatasetSpec } from "@/lib/python";

export const branchSalesDataset: DatasetSpec = {
  id: "branch-sales",
  title: "Penjualan Nasional Multi-Cabang (pandas DataFrame)",
  requiresPandas: true,
  setupCode: `
import pandas as pd

df_wilayah = pd.DataFrame([
    {"id": 1, "kode_wilayah": "JABO", "nama_wilayah": "Jabodetabek"},
    {"id": 2, "kode_wilayah": "JABA", "nama_wilayah": "Jawa Barat"},
    {"id": 3, "kode_wilayah": "JATI", "nama_wilayah": "Jawa Timur"},
])

df_cabang = pd.DataFrame([
    {"id": 1, "wilayah_id": 1, "kode_cabang": "JKT-PST", "nama_cabang": "Jakarta Pusat", "target_bulanan": 120000000},
    {"id": 2, "wilayah_id": 1, "kode_cabang": "BGR-01", "nama_cabang": "Bogor Kota", "target_bulanan": 80000000},
    {"id": 3, "wilayah_id": 2, "kode_cabang": "BDG-DGO", "nama_cabang": "Bandung Dago", "target_bulanan": 95000000},
    {"id": 4, "wilayah_id": 3, "kode_cabang": "SBY-DRM", "nama_cabang": "Surabaya Darmo", "target_bulanan": 110000000},
])

df_penjualan_cabang = pd.DataFrame([
    {"id": 1, "cabang_id": 1, "tanggal": "2026-10-01", "kategori": "Minuman", "omzet": 38000000, "margin": 19000000, "catatan": "Kuartal awal"},
    {"id": 2, "cabang_id": 1, "tanggal": "2026-10-02", "kategori": "Makanan", "omzet": 44000000, "margin": 17600000, "catatan": None},
    {"id": 3, "cabang_id": 2, "tanggal": "2026-10-01", "kategori": "Minuman", "omzet": 26000000, "margin": 13000000, "catatan": None},
    {"id": 4, "cabang_id": 2, "tanggal": "2026-10-02", "kategori": "Snack", "omzet": 19500000, "margin": 9750000, "catatan": "Promo akhir pekan"},
    {"id": 5, "cabang_id": 3, "tanggal": "2026-10-01", "kategori": "Minuman", "omzet": 34000000, "margin": 17000000, "catatan": None},
    {"id": 6, "cabang_id": 3, "tanggal": "2026-10-02", "kategori": "Makanan", "omzet": 41000000, "margin": 16400000, "catatan": None},
    {"id": 7, "cabang_id": 4, "tanggal": "2026-10-01", "kategori": "Minuman", "omzet": 49000000, "margin": 24500000, "catatan": "Tertinggi bulan ini"},
    {"id": 8, "cabang_id": 4, "tanggal": "2026-10-02", "kategori": "Makanan", "omzet": 52000000, "margin": 20800000, "catatan": None},
])
`.trim(),
  tables: [
    {
      name: "df_wilayah",
      rowCount: 3,
      role: "dimension",
      columns: [
        { name: "id", dtype: "int64", nullable: false },
        { name: "kode_wilayah", dtype: "object", nullable: false },
        { name: "nama_wilayah", dtype: "object", nullable: false },
      ],
    },
    {
      name: "df_cabang",
      rowCount: 4,
      role: "dimension",
      columns: [
        { name: "id", dtype: "int64", nullable: false },
        { name: "wilayah_id", dtype: "int64", nullable: false },
        { name: "kode_cabang", dtype: "object", nullable: false },
        { name: "nama_cabang", dtype: "object", nullable: false },
        { name: "target_bulanan", dtype: "int64", nullable: false },
      ],
    },
    {
      name: "df_penjualan_cabang",
      rowCount: 8,
      role: "fact",
      columns: [
        { name: "id", dtype: "int64", nullable: false },
        { name: "cabang_id", dtype: "int64", nullable: false },
        { name: "tanggal", dtype: "object", nullable: false },
        { name: "kategori", dtype: "object", nullable: false },
        { name: "omzet", dtype: "int64", nullable: false },
        { name: "margin", dtype: "int64", nullable: false },
        { name: "catatan", dtype: "object", nullable: true },
      ],
    },
  ],
  variables: [
    { name: "df_wilayah", type: "DataFrame" },
    { name: "df_cabang", type: "DataFrame" },
    { name: "df_penjualan_cabang", type: "DataFrame" },
  ],
};
