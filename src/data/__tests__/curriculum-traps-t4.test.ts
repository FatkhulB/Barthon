import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  createNodeEngine,
  gradeSubmission,
  type PythonEngine,
} from "@/lib/python";

describe("Tier 4 Curriculum Traps", () => {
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

  it("includes all 6 Tier 4 missions (4.1-4.5 + Boss 4.6)", () => {
    const t4 = catalog.listMissions(4);
    expect(t4.map((m) => m.moduleCode)).toEqual([
      "4.1",
      "4.2",
      "4.3",
      "4.4",
      "4.5",
      "4.6",
    ]);
    expect(t4.find((m) => m.moduleCode === "4.6")?.isBoss).toBe(true);
    for (const m of t4) {
      expect(catalog.variants(m.id).length).toBeGreaterThanOrEqual(4);
    }
  });

  it("4.1 requires a generator function (yield)", async () => {
    const m = catalog.get("t4-41-generators-itertools")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `def arus_omzet(rows):\n    return [r["omzet_tunai"] + r["omzet_qris"] for r in rows]\ntotal_streaming = sum(arus_omzet(kas_harian))`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-41-list",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D2.passed).toBe(false);
    expect(bad.stars).toBeLessThan(2);
  }, 30_000);

  it("4.3 requires @dataclass definition", async () => {
    const m = catalog.get("t4-43-dataclass-enum-validasi")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `hasil_sku = [{"sku": s["sku"], "margin": s["harga_jual"] - s["harga_beli"]} for s in sorted(sku_retail, key=lambda x: x["sku"])]`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-43-no-dc",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D2.passed).toBe(false);
    expect(bad.stars).toBeLessThan(2);
  }, 30_000);

  it("4.5 guards recursion against cycles via visited set", async () => {
    const m = catalog.get("t4-45-rekursi-hirarki-cycle")!;
    await ensureDataset(m.datasetId);
    const cyclic = await engine.fork();
    try {
      await cyclic.run(
        `pegawai_cyclic = [{"id": 1, "atasan_id": 2}, {"id": 2, "atasan_id": 1}]`,
      );
      const runRef = await cyclic.run(
        `${m.gradingSpec.referenceCode}\n_cek_cycle = len(rantai_atasan(pegawai_cyclic, 1))`,
        { exprOnly: false },
      );
      expect(runRef.ok).toBe(true);
    } finally {
      await cyclic.dispose();
    }
  }, 30_000);
});
