import type { DatasetSpec } from "@/lib/python";

export const hrPayrollDataset: DatasetSpec = {
  id: "hr-payroll",
  title: "HR & Payroll Indonesia — Departemen, Karyawan & Lembur",
  requiresPandas: false,
  setupCode: `
departemen = [
    {"id": 1, "kode": "ENG", "nama_dept": "Engineering & Data", "lokasi": "Jakarta"},
    {"id": 2, "kode": "OPS", "nama_dept": "Operasional Gudang", "lokasi": "Bekasi"},
    {"id": 3, "kode": "FIN", "nama_dept": "Finance & Tax", "lokasi": "Jakarta"},
]

karyawan = [
    {"id": 1, "nik": "NIK-001", "nama": "Raka Pratama", "dept_id": 1, "jabatan": "Data Engineer", "tanggal_masuk": "2022-03-01", "gaji_pokok": 12000000, "tunjangan": 2500000, "status_ptkp": "TK/0", "email": "raka@barthon.id"},
    {"id": 2, "nik": "NIK-002", "nama": "Nadya Kusuma", "dept_id": 1, "jabatan": "Analytics Lead", "tanggal_masuk": "2021-07-15", "gaji_pokok": 16500000, "tunjangan": 3500000, "status_ptkp": "K/1", "email": "nadya@barthon.id"},
    {"id": 3, "nik": "NIK-003", "nama": "Bagas Santoso", "dept_id": 2, "jabatan": "Koordinator Shift", "tanggal_masuk": "2023-01-10", "gaji_pokok": 7500000, "tunjangan": 1200000, "status_ptkp": "K/0", "email": None},
    {"id": 4, "nik": "NIK-004", "nama": "Sinta Rahayu", "dept_id": 3, "jabatan": "Tax Specialist", "tanggal_masuk": "2022-11-01", "gaji_pokok": 10500000, "tunjangan": 2000000, "status_ptkp": "TK/0", "email": "sinta@barthon.id"},
    {"id": 5, "nik": "NIK-005", "nama": "Dewa Mahendra", "dept_id": 2, "jabatan": "Staf Logistik", "tanggal_masuk": "2024-02-01", "gaji_pokok": 6200000, "tunjangan": 800000, "status_ptkp": "TK/0", "email": "dewa@barthon.id"},
]

absensi_lembur = [
    {"id": 1, "karyawan_id": 1, "periode": "2026-10-01", "jam_lembur": 8, "tarif_jam": 75000, "bonus_kinerja": 1500000},
    {"id": 2, "karyawan_id": 2, "periode": "2026-10-01", "jam_lembur": 4, "tarif_jam": 95000, "bonus_kinerja": 2500000},
    {"id": 3, "karyawan_id": 3, "periode": "2026-10-01", "jam_lembur": 14, "tarif_jam": 45000, "bonus_kinerja": None},
    {"id": 4, "karyawan_id": 4, "periode": "2026-10-01", "jam_lembur": 6, "tarif_jam": 65000, "bonus_kinerja": 1000000},
    {"id": 5, "karyawan_id": 5, "periode": "2026-10-01", "jam_lembur": 10, "tarif_jam": 38000, "bonus_kinerja": 500000},
]
`.trim(),
  tables: [],
  variables: [
    { name: "departemen", type: "list[dict]" },
    { name: "karyawan", type: "list[dict]" },
    { name: "absensi_lembur", type: "list[dict]" },
  ],
};
