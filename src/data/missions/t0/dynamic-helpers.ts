import { hashSeed, mulberry32, type DatasetSpec } from "@/lib/python";

const DRINK_NAMES_A = [
  "Kopi Tubruk Gayo",
  "Kopi Hitam Aceh",
  "Kopi Robusta Lampung",
  "Kopi Susu Kampung",
] as const;

const DRINK_NAMES_B = [
  "Es Teh Tarik",
  "Es Jeruk Peras",
  "Teh Pandan Dingin",
  "Es Lemon Sereh",
] as const;

const DRINK_NAMES_C = [
  "Matcha Susu Premium",
  "Cokelat Belgia Dingin",
  "Red Velvet Latte",
  "Kopi Aren Spesial",
] as const;

const FOOD_NAMES_A = [
  "Roti Bakar Cokelat",
  "Roti Bakar Keju",
  "Mie Tek-Tek Jawa",
  "Soto Ayam Lamongan",
] as const;

const FOOD_NAMES_B = [
  "Nasi Goreng Kampung",
  "Nasi Ayam Geprek",
  "Nasi Rendang Spesial",
  "Bakmi Goreng Jawa",
] as const;

const SNACK_NAMES_A = [
  "Pisang Goreng Krispi",
  "Tahu Crispy Pedas",
  "Bakwan Jagung",
  "Cireng Bumbu Rujak",
] as const;

const SNACK_NAMES_B = [
  "Tempe Mendoan",
  "Risol Mayo",
  "Lumpia Semarang",
  "Singkong Keju",
] as const;

const CASHIERS = ["Sari", "Budi", "Rina", "Dewi", "Andi", "Tono"] as const;
const METHODS = ["Tunai", "QRIS", "Transfer"] as const;

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

function step500(rng: () => number, minSteps: number, maxSteps: number): number {
  const steps = minSteps + Math.floor(rng() * (maxSteps - minSteps + 1));
  return steps * 500;
}

export function formatSeedTag(seed: string): string {
  return hashSeed(seed).toString(36).toUpperCase().padStart(4, "0").slice(0, 6);
}

/**
 * Deterministically mutates `warung-kas` Python lists/dicts while preserving field schemas.
 */
export function buildDynamicWarungDataset(
  baseDataset: DatasetSpec,
  seed: string,
): DatasetSpec {
  const rng = mulberry32(hashSeed(`warung-dyn:${seed}`));

  const products = [
    { id: 1, kode: "WRG-01", nama: pick(DRINK_NAMES_A, rng), kategori: "Minuman", harga: 7000 + step500(rng, 0, 4), stok: 30 + Math.floor(rng() * 30), aktif: true },
    { id: 2, kode: "WRG-02", nama: pick(DRINK_NAMES_B, rng), kategori: "Minuman", harga: 9500 + step500(rng, 0, 4), stok: 35 + Math.floor(rng() * 35), aktif: true },
    { id: 3, kode: "WRG-03", nama: pick(DRINK_NAMES_C, rng), kategori: "Minuman", harga: 23000 + step500(rng, 0, 6), stok: 15 + Math.floor(rng() * 15), aktif: true },
    { id: 4, kode: "WRG-04", nama: pick(FOOD_NAMES_A, rng), kategori: "Makanan", harga: 14000 + step500(rng, 0, 5), stok: 14 + Math.floor(rng() * 15), aktif: true },
    { id: 5, kode: "WRG-05", nama: pick(FOOD_NAMES_B, rng), kategori: "Makanan", harga: 25000 + step500(rng, 0, 6), stok: 10 + Math.floor(rng() * 14), aktif: true },
    { id: 6, kode: "WRG-06", nama: pick(SNACK_NAMES_A, rng), kategori: "Snack", harga: 10000 + step500(rng, 0, 4), stok: 20 + Math.floor(rng() * 20), aktif: true },
    { id: 7, kode: "WRG-07", nama: pick(SNACK_NAMES_B, rng), kategori: "Snack", harga: 8000 + step500(rng, 0, 3), stok: 25 + Math.floor(rng() * 25), aktif: true },
    { id: 8, kode: "WRG-08", nama: "Beras Pandan Wangi 5kg", kategori: "Sembako", harga: 68000 + step500(rng, 0, 12), stok: 8 + Math.floor(rng() * 10), aktif: true },
    { id: 9, kode: "WRG-09", nama: "Sirup Melon Klasik", kategori: "Minuman", harga: 11000 + step500(rng, 0, 4), stok: 0, aktif: false },
  ].map((p) => ({
    ...p,
    modal: Math.max(1000, Math.floor((p.harga * 0.45) / 500) * 500),
  }));

  const prodLines = products
    .map(
      (p) =>
        `    {"id": ${p.id}, "kode": ${JSON.stringify(p.kode)}, "nama": ${JSON.stringify(p.nama)}, "kategori": ${JSON.stringify(p.kategori)}, "harga": ${p.harga}, "modal": ${p.modal}, "stok": ${p.stok}, "aktif": ${p.aktif ? "True" : "False"}},`,
    )
    .join("\n");

  const txLines: string[] = [];
  for (let id = 1; id <= 10; id++) {
    const day = 1 + Math.floor((id - 1) / 3);
    const produkId = 1 + ((id + Math.floor(rng() * 3)) % 8);
    const qty = 1 + Math.floor(rng() * 6);
    const diskon = id % 3 === 0 ? 1000 : 0;
    const metode = METHODS[(id - 1) % METHODS.length];
    const kasir = pick(CASHIERS, rng);
    const catatan = id % 2 === 0 ? JSON.stringify(`Transaksi #${id}`) : "None";
    txLines.push(
      `    {"id": ${id}, "tanggal": "2026-11-0${day}", "produk_id": ${produkId}, "qty": ${qty}, "diskon_unit": ${diskon}, "metode_bayar": ${JSON.stringify(metode)}, "kasir": ${JSON.stringify(kasir)}, "catatan": ${catatan}},`,
    );
  }

  const kasLines: string[] = [];
  for (let id = 1; id <= 6; id++) {
    const tunai = 380000 + Math.floor(rng() * 35) * 10000;
    const qris = 320000 + Math.floor(rng() * 30) * 10000;
    const biaya = 180000 + Math.floor(rng() * 14) * 10000;
    const catatan = id % 2 === 1 ? JSON.stringify(`Rekap hari ${id}`) : "None";
    kasLines.push(
      `    {"id": ${id}, "tanggal": "2026-11-0${id}", "omzet_tunai": ${tunai}, "omzet_qris": ${qris}, "biaya_ops": ${biaya}, "catatan": ${catatan}},`,
    );
  }

  return {
    ...baseDataset,
    setupCode: [
      "produk_warung = [",
      prodLines,
      "]",
      "",
      "transaksi_warung = [",
      txLines.join("\n"),
      "]",
      "",
      "kas_harian = [",
      kasLines.join("\n"),
      "]",
    ].join("\n"),
  };
}
