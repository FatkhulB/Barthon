import type { DatasetSpec } from "@/lib/python";

export const kprFinanceDataset: DatasetSpec = {
  id: "kpr-finance",
  title: "Finance, KPR & Piutang — Nasabah, Pinjaman & Invoice",
  requiresPandas: false,
  setupCode: `
nasabah_kpr = [
    {"id": 1, "nama": "Fajar Nugroho", "kota": "Tangerang", "penghasilan_bulanan": 18000000},
    {"id": 2, "nama": "Gita Rahmawati", "kota": "Bekasi", "penghasilan_bulanan": 24000000},
    {"id": 3, "nama": "Hendra Wijaya", "kota": "Depok", "penghasilan_bulanan": 15000000},
]

pinjaman_kpr = [
    {"id": 1, "nasabah_id": 1, "pokok_pinjaman": 450000000, "bunga_tahunan": 7.50, "tenor_bulan": 180, "tanggal_akad": "2025-06-15"},
    {"id": 2, "nasabah_id": 2, "pokok_pinjaman": 680000000, "bunga_tahunan": 6.80, "tenor_bulan": 240, "tanggal_akad": "2026-01-10"},
    {"id": 3, "nasabah_id": 3, "pokok_pinjaman": 320000000, "bunga_tahunan": 8.20, "tenor_bulan": 120, "tanggal_akad": "2026-04-20"},
]

invoice_piutang = [
    {"id": 1, "no_invoice": "INV-FIN-01", "klien": "PT Maju Jaya", "tanggal_terbit": "2026-09-01", "jatuh_tempo": "2026-10-01", "tanggal_bayar": "2026-09-28", "nominal": 25000000},
    {"id": 2, "no_invoice": "INV-FIN-02", "klien": "CV Karya Mandiri", "tanggal_terbit": "2026-09-15", "jatuh_tempo": "2026-10-15", "tanggal_bayar": None, "nominal": 18500000},
    {"id": 3, "no_invoice": "INV-FIN-03", "klien": "PT Sinar Abadi", "tanggal_terbit": "2026-10-05", "jatuh_tempo": "2026-11-04", "tanggal_bayar": None, "nominal": 42000000},
    {"id": 4, "no_invoice": "INV-FIN-04", "klien": "PT Optima Niaga", "tanggal_terbit": "2026-10-20", "jatuh_tempo": "2026-11-19", "tanggal_bayar": "2026-11-10", "nominal": 14200000},
]
`.trim(),
  tables: [],
  variables: [
    { name: "nasabah_kpr", type: "list[dict]" },
    { name: "pinjaman_kpr", type: "list[dict]" },
    { name: "invoice_piutang", type: "list[dict]" },
  ],
};
