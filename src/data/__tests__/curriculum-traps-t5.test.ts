import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  createNodeEngine,
  gradeSubmission,
  type PythonEngine,
} from "@/lib/python";

describe("Tier 5 Curriculum Traps", () => {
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

  it("includes all 7 Tier 5 missions (5.1-5.6 + Boss 5.7) bringing total to 38 missions / 152 branches", () => {
    const t5 = catalog.listMissions(5);
    expect(t5.map((m) => m.moduleCode)).toEqual([
      "5.1",
      "5.2",
      "5.3",
      "5.4",
      "5.5",
      "5.6",
      "5.7",
    ]);
    expect(t5.find((m) => m.moduleCode === "5.7")?.isBoss).toBe(true);
    expect(catalog.listMissions().length).toBe(38);
    const totalBranches = catalog
      .listMissions()
      .reduce((sum, m) => sum + catalog.variants(m.id).length, 0);
    expect(totalBranches).toBe(152);
  });

  it("5.2 uses Decimal for exact KPR PMT calculation", async () => {
    const m = catalog.get("t5-52-finansial-eksak-decimal")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `p = pinjaman_kpr[0]\nr = p["bunga_tahunan"] / 100 / 12\nn = p["tenor_bulan"]\npmt = round(p["pokok_pinjaman"] * (r * (1 + r) ** n) / ((1 + r) ** n - 1))`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-52-float",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D2.passed).toBe(false);
    expect(bad.stars).toBeLessThan(2);
  }, 30_000);

  it("5.4 catches shallow copy mutation leaking to caller input under D3", async () => {
    const m = catalog.get("t5-54-memori-aliasing-deepcopy")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `def naikkan_harga_aman(items, tambah):\n    salinan = items.copy()\n    for it in salinan:\n        it["harga"] += tambah\n    return salinan`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-54-shallow",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D3.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D3_INPUT_MUTATED")).toBe(true);
  }, 30_000);

  it("5.5 rejects O(n^2) nested dedup/lookup or .iterrows() under D5", async () => {
    const m = catalog.get("t5-55-performa-bigo-vektorisasi")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `def ada_irisan(list_a, list_b):\n    for a in list_a:\n        for b in list_b:\n            if a == b:\n                return True\n    return False`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-55-on2",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D5.passed).toBe(false);
    expect(bad.stars).toBeLessThan(3);
  }, 60_000);
});
