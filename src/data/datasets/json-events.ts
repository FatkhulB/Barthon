import type { DatasetSpec } from "@/lib/python";

export const jsonEventsDataset: DatasetSpec = {
  id: "json-events",
  title: "Log Event Aplikasi & Payload JSON Bersarang",
  requiresPandas: false,
  setupCode: `
event_aplikasi = [
    {
        "id": 1,
        "user_id": 101,
        "event_name": "checkout",
        "created_at": "2026-11-01",
        "payload": {"channel": "mobile", "total": 240000, "items": [{"sku": "WRG-01", "qty": 2}, {"sku": "WRG-04", "qty": 1}]},
        "tags": ["promo", "qris"],
        "catatan_ops": "Sukses cepat",
    },
    {
        "id": 2,
        "user_id": 102,
        "event_name": "signup",
        "created_at": "2026-11-01",
        "payload": {"channel": "web", "utm": "ig_ads"},
        "tags": ["organik", "web"],
        "catatan_ops": None,
    },
    {
        "id": 3,
        "user_id": 101,
        "event_name": "checkout",
        "created_at": "2026-11-02",
        "payload": {"channel": "web", "total": 150000, "items": [{"sku": "WRG-05", "qty": 3}]},
        "tags": ["web", "transfer"],
        "catatan_ops": None,
    },
    {
        "id": 4,
        "user_id": 103,
        "event_name": "checkout",
        "created_at": "2026-11-03",
        "payload": {"channel": "mobile", "total": 480000, "items": [{"sku": "WRG-08", "qty": 2}]},
        "tags": ["vip", "qris"],
        "catatan_ops": "Prioritas kirim",
    },
]
`.trim(),
  tables: [],
  variables: [{ name: "event_aplikasi", type: "list[dict]" }],
};
