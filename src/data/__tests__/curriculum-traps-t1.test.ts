import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  createNodeEngine,
  gradeSubmission,
  type PythonEngine,
} from "@/lib/python";

describe("Tier 1 Curriculum Traps", () => {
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

  it("includes all 7 Tier 1 missions (1.1-1.6 + Boss 1.7)", () => {
    const t1 = catalog.listMissions(1);
    expect(t1.map((m) => m.moduleCode)).toEqual([
      "1.1",
      "1.2",
      "1.3",
      "1.4",
      "1.5",
      "1.6",
      "1.7",
    ]);
    expect(t1.find((m) => m.moduleCode === "1.7")?.isBoss).toBe(true);
    for (const m of t1) {
      expect(catalog.variants(m.id).length).toBeGreaterThanOrEqual(4);
    }
  });

  it("1.1 rejects raw binary float 0.1 + 0.2 arithmetic without Decimal", async () => {
    const m = catalog.get("t1-11-float-decimal-ppn")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `p = produk_warung[0]\nharga = float(p["harga"])\nppn_raw = harga * 0.11\ncheck_float = 0.1 + 0.2 == 0.3\nhasil_ppn = {\n    "cek_akurat": check_float,\n    "dpp": int(p["harga"]),\n    "ppn": int(round(ppn_raw)),\n    "total": int(round(harga + ppn_raw)),\n}`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-11-float",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.stars).toBeLessThan(2);
    expect(bad.dims.D2.passed).toBe(false);
  }, 30_000);

  it("1.2 catches == None anti-pattern under D4", async () => {
    const m = catalog.get("t1-12-none-truthiness")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `ringkasan_catatan = []\nfor t in transaksi_warung:\n    teks = "Kosong" if t["catatan"] == None else t["catatan"]\n    diskon_ada = t["diskon_unit"] != None and t["diskon_unit"] > 0\n    ringkasan_catatan.append({"id": t["id"], "catatan": teks, "diskon_ada": diskon_ada})`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-12-eq-none",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D4.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D4_EQ_NONE")).toBe(true);
    expect(bad.stars).toBeLessThan(3);
  }, 30_000);

  it("1.3 catches in-place .sort() mutation of input list under D3", async () => {
    const m = catalog.get("t1-13-list-indexing-slicing")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `produk_warung.sort(key=lambda x: x["harga"], reverse=True)\ntermahal_3 = [p["nama"] for p in produk_warung[:3]]\ntermurah = produk_warung[-1]["nama"]\nrentang = {"termahal_3": termahal_3, "termurah": termurah}`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-13-mutate",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D3.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D3_INPUT_MUTATED")).toBe(true);
    expect(bad.stars).toBeLessThan(2);
  }, 30_000);

  it("1.6 catches mutable default argument [] under D4", async () => {
    const m = catalog.get("t1-16-def-pure-pep484")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `def hitung_keranjang(items, diskon_list=[]):\n    subtotal = sum(i["qty"] * i["harga"] for i in items)\n    potongan = sum(diskon_list)\n    return max(0, subtotal - potongan)`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-16-mutable-default",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D4.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D4_MUTABLE_DEFAULT")).toBe(true);
    expect(bad.stars).toBeLessThan(3);
  }, 30_000);
});
