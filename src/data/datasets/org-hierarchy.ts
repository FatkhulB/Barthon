import type { DatasetSpec } from "@/lib/python";

export const orgHierarchyDataset: DatasetSpec = {
  id: "org-hierarchy",
  title: "Struktur Organisasi & Kategori Bertingkat (Rekursi)",
  requiresPandas: false,
  setupCode: `
pegawai_struktur = [
    {"id": 1, "nama": "Bima Sakti", "jabatan": "CEO", "divisi": "Eksekutif", "atasan_id": None, "gaji": 45000000},
    {"id": 2, "nama": "Citra Lestari", "jabatan": "VP Engineering", "divisi": "Teknologi", "atasan_id": 1, "gaji": 30000000},
    {"id": 3, "nama": "Dimas Saputra", "jabatan": "VP Operations", "divisi": "Operasional", "atasan_id": 1, "gaji": 28000000},
    {"id": 4, "nama": "Eka Putri", "jabatan": "Lead Data", "divisi": "Teknologi", "atasan_id": 2, "gaji": 20000000},
    {"id": 5, "nama": "Farhan Hakim", "jabatan": "Data Analyst", "divisi": "Teknologi", "atasan_id": 4, "gaji": 13000000},
    {"id": 6, "nama": "Gilang Ramadhan", "jabatan": "Warehouse Lead", "divisi": "Operasional", "atasan_id": 3, "gaji": 15000000},
]

kategori_hierarki = [
    {"id": 1, "nama_kategori": "Elektronik", "induk_id": None},
    {"id": 2, "nama_kategori": "Komputer", "induk_id": 1},
    {"id": 3, "nama_kategori": "Laptop", "induk_id": 2},
    {"id": 4, "nama_kategori": "Aksesoris", "induk_id": 1},
    {"id": 5, "nama_kategori": "Keyboard", "induk_id": 4},
]
`.trim(),
  tables: [],
  variables: [
    { name: "pegawai_struktur", type: "list[dict]" },
    { name: "kategori_hierarki", type: "list[dict]" },
  ],
};
