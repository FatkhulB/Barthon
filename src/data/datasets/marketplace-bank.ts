import type { DatasetSpec } from "@/lib/python";

export const marketplaceBankDataset: DatasetSpec = {
  id: "marketplace-bank",
  title: "Rekonsiliasi Order Marketplace vs Mutasi Bank",
  requiresPandas: false,
  setupCode: `
order_marketplace = [
    {"id": 1, "kode_order": "MP-1001", "platform": "Tokopedia", "tanggal_order": "2026-11-01", "nilai_tagihan": 1200000, "biaya_admin": 48000, "status_kirim": "Selesai"},
    {"id": 2, "kode_order": "MP-1002", "platform": "Shopee", "tanggal_order": "2026-11-01", "nilai_tagihan": 850000, "biaya_admin": 42500, "status_kirim": "Selesai"},
    {"id": 3, "kode_order": "MP-1003", "platform": "Tokopedia", "tanggal_order": "2026-11-02", "nilai_tagihan": 640000, "biaya_admin": 25600, "status_kirim": "Dikirim"},
    {"id": 4, "kode_order": "MP-1004", "platform": "Lazada", "tanggal_order": "2026-11-02", "nilai_tagihan": 950000, "biaya_admin": 38000, "status_kirim": "Selesai"},
    {"id": 5, "kode_order": "MP-1005", "platform": "Shopee", "tanggal_order": "2026-11-03", "nilai_tagihan": 420000, "biaya_admin": 21000, "status_kirim": "Selesai"},
]

mutasi_bank = [
    {"id": 1, "kode_referensi": "MP-1001", "tanggal_cair": "2026-11-03", "bank": "BCA", "nominal_cair": 1152000, "catatan": "Settlement penuh"},
    {"id": 2, "kode_referensi": "MP-1002", "tanggal_cair": "2026-11-03", "bank": "Mandiri", "nominal_cair": 800000, "catatan": "Selisih potongan promo"},
    {"id": 3, "kode_referensi": "MP-1004", "tanggal_cair": "2026-11-04", "bank": "BCA", "nominal_cair": 912000, "catatan": None},
    {"id": 4, "kode_referensi": "MP-9999", "tanggal_cair": "2026-11-04", "bank": "BRI", "nominal_cair": 300000, "catatan": "Setoran tidak dikenal"},
]
`.trim(),
  tables: [],
  variables: [
    { name: "order_marketplace", type: "list[dict]" },
    { name: "mutasi_bank", type: "list[dict]" },
  ],
};
