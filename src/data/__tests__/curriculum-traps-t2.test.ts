import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  createNodeEngine,
  gradeSubmission,
  type PythonEngine,
} from "@/lib/python";

describe("Tier 2 Curriculum Traps", () => {
  const catalog = createCatalog(content);
  let engine: PythonEngine;
  let loadedDatasetId: string | null = null;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 60_000);

  afterAll(async () => {
    await engine.dispose();
  });

  async function ensureDataset(id: string) {
    if (loadedDatasetId === id) return;
    await engine.reset(catalog.dataset(id));
    loadedDatasetId = id;
  }

  it("includes all 7 Tier 2 missions (2.1-2.6 + Boss 2.7)", () => {
    const t2 = catalog.listMissions(2);
    expect(t2.map((m) => m.moduleCode)).toEqual([
      "2.1",
      "2.2",
      "2.3",
      "2.4",
      "2.5",
      "2.6",
      "2.7",
    ]);
    expect(t2.find((m) => m.moduleCode === "2.7")?.isBoss).toBe(true);
    for (const m of t2) {
      expect(catalog.variants(m.id).length).toBeGreaterThanOrEqual(4);
    }
  });

  it("2.1 catches range(len(...)) anti-pattern under D4", async () => {
    const m = catalog.get("t2-21-comprehension-enumerate-zip")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `daftar_bernomor = []\nfor i in range(len(produk_warung)):\n    p = produk_warung[i]\n    daftar_bernomor.append(f"{i + 1}. {p['nama']}")`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-21-rangelen",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D4.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D4_RANGE_LEN")).toBe(true);
    expect(bad.stars).toBeLessThan(3);
  }, 30_000);

  it("2.2 catches unstripped dirty text", async () => {
    const m = catalog.get("t2-22-pembersihan-teks-str")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `kontak_bersih = [{"nama": p["nama_pemasok"], "kota": p["kota"]} for p in pemasok]`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-22-dirty",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D1.passed).toBe(false);
    expect(bad.stars).toBe(0);
  }, 30_000);

  it("2.5 catches bare except: anti-pattern under D4", async () => {
    const m = catalog.get("t2-25-try-except-spesifik")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `def bagi_aman(a, b):\n    try:\n        return a / b\n    except:\n        return None`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-25-bare-except",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D4.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D4_BARE_EXCEPT")).toBe(true);
    expect(bad.stars).toBeLessThan(3);
  }, 30_000);

  it("2.7 catches naive dict overwrite failing fanout reconciliation", async () => {
    const m = catalog.get("t2-27-boss-rekonsiliasi-marketplace")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `bank_agg = {m["kode_referensi"].strip().upper(): m["nominal_cair"] for m in mutasi_bank}\norder_codes = set()\ndetail = []\nfor o in sorted(order_marketplace, key=lambda x: x["kode_order"].strip().upper()):\n    kode = o["kode_order"].strip().upper()\n    order_codes.add(kode)\n    harapan = o["nilai_tagihan"] - o["biaya_admin"]\n    if kode not in bank_agg:\n        status, aktual, selisih = "BELUM_CAIR", 0, -harapan\n    else:\n        aktual = bank_agg[kode]\n        selisih = aktual - harapan\n        status = "COCOK" if selisih == 0 else "SELISIH"\n    detail.append({"kode_order": kode, "harapan_cair": harapan, "cair_aktual": aktual, "selisih": selisih, "status": status})\nmutasi_asing = sorted(set(bank_agg.keys()) - order_codes)\nlaporan_rekon = {"detail": detail, "mutasi_asing": mutasi_asing}`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-27-fanout-1",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D2.passed).toBe(false);
    expect(bad.stars).toBeLessThan(2);
  }, 30_000);
});
