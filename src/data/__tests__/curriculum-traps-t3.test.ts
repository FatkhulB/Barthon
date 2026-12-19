import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  createNodeEngine,
  gradeSubmission,
  type PythonEngine,
} from "@/lib/python";

describe("Tier 3 Curriculum Traps (pandas)", () => {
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

  it("includes all 6 Tier 3 missions (3.1-3.5 + Boss 3.6)", () => {
    const t3 = catalog.listMissions(3);
    expect(t3.map((m) => m.moduleCode)).toEqual([
      "3.1",
      "3.2",
      "3.3",
      "3.4",
      "3.5",
      "3.6",
    ]);
    expect(t3.find((m) => m.moduleCode === "3.6")?.isBoss).toBe(true);
    for (const m of t3) {
      expect(catalog.variants(m.id).length).toBeGreaterThanOrEqual(4);
    }
  });

  it("3.1 rejects .iterrows() on vectorized pandas task under D5", async () => {
    const m = catalog.get("t3-31-series-dataframe-loc")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `import pandas as pd\nrows = []\nfor _, r in df_penjualan_cabang.iterrows():\n    if r["kategori"] == "Minuman" and r["omzet"] >= 30000000:\n        rows.append({"id": r["id"], "omzet": r["omzet"], "margin": r["margin"]})\ndf_hasil = pd.DataFrame(rows).reset_index(drop=True)`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-31-iterrows",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D5.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D5_FORBID_ITERROWS")).toBe(true);
    expect(bad.stars).toBeLessThan(3);
  }, 60_000);

  it("3.2 catches == float('nan') anti-pattern under D4", async () => {
    const m = catalog.get("t3-32-missing-values-str-dt")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `import pandas as pd\ndf = df_penjualan_cabang.copy()\ndf["catatan_bersih"] = df["catatan"].apply(lambda x: "Tanpa Catatan" if x == float("nan") or x is None else str(x).strip())\ndf_hasil = df[["id", "catatan_bersih"]].reset_index(drop=True)`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-32-nan-eq",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D4.passed).toBe(false);
    expect(bad.diagnostics.some((d) => d.code === "D4_NAN_EQUALITY")).toBe(true);
  }, 60_000);

  it("3.4 rejects raw fan-out merge without validate/pre-agg", async () => {
    const m = catalog.get("t3-34-merge-anti-fanout")!;
    await ensureDataset(m.datasetId);
    const bad = await gradeSubmission(
      m.gradingSpec,
      `import pandas as pd\ndf_hasil = df_penjualan_cabang.merge(df_cabang, left_on="cabang_id", right_on="id")[["nama_cabang", "omzet"]].rename(columns={"omzet": "total_omzet"})`,
      {
        engine,
        dataset: catalog.dataset(m.datasetId),
        seed: "trap-34-fanout",
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      },
    );
    expect(bad.dims.D1.passed).toBe(false);
    expect(bad.stars).toBe(0);
  }, 60_000);
});
