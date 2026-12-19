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
});
