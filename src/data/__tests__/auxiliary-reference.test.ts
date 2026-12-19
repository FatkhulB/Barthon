import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  buildSensitivityGrid,
  createNodeEngine,
  exportJupyterNotebook,
  exportPythonScript,
  gradeSubmission,
  importPythonOrNotebook,
  runAnalytics,
  runComplexityComparison,
  runEtlPipeline,
  runHeapLab,
  runStepDebugger,
  simulateMonth2Refresh,
  type PythonEngine,
} from "@/lib/python";

describe("Auxiliary Reference & Project Content Integrity (Task 9b)", () => {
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

  it("includes >= 90 runnable playbook entries across 9 categories", async () => {
    const entries = catalog.playbook();
    expect(entries.length).toBeGreaterThanOrEqual(90);

    const categories = new Set(entries.map((e) => e.category));
    expect(categories.size).toBe(9);

    const slugs = new Set(entries.map((e) => e.slug));
    expect(slugs.size).toBe(entries.length);

    for (const e of entries) {
      expect(catalog.hasCopy(e.summaryId)).toBe(true);
      expect(catalog.hasCopy(e.pitfallId)).toBe(true);
      expect(catalog.hasCopy(e.logicExplanationId)).toBe(true);
      expect(catalog.hasCopy(e.whyUseThisId)).toBe(true);
      expect(catalog.hasCopy(e.alternativeVsId)).toBe(true);
      for (const rel of e.relatedSlugs) {
        expect(slugs.has(rel), `Playbook ${e.slug} unknown relatedSlug ${rel}`).toBe(true);
      }

      const ds = catalog.dataset(e.datasetId);
      await ensureDataset(ds.id);
      const fork = await engine.fork();
      try {
        const res = await fork.run(e.exampleCode);
        expect(
          res.ok,
          `Playbook ${e.slug} example failed: ${res.ok ? "" : JSON.stringify(res.error)}`,
        ).toBe(true);
      } finally {
        await fork.dispose();
      }
    }
  }, 180_000);

  it("includes 6 Analytics, 4 ETL (with Month-2 refresh), and 9 Engine labs running cleanly", async () => {
    const analytics = catalog.labs("analytics");
    const etl = catalog.labs("etl");
    const engineLabs = catalog.labs("engine");
    expect(analytics.length).toBeGreaterThanOrEqual(6);
    expect(etl.length).toBeGreaterThanOrEqual(4);
    expect(engineLabs.length).toBeGreaterThanOrEqual(9);

    for (const lab of analytics) {
      expect(catalog.hasCopy(lab.titleId)).toBe(true);
      expect(catalog.hasCopy(lab.briefId)).toBe(true);
      expect(lab.analyticsConfig).toBeDefined();
      await ensureDataset(lab.datasetId);
      const res = await runAnalytics(engine, lab.analyticsConfig!);
      expect(
        res.ok,
        `Analytics lab ${lab.id} failed: ${res.ok ? "" : JSON.stringify(res.error)}`,
      ).toBe(true);
    }

    for (const lab of etl) {
      expect(catalog.hasCopy(lab.titleId)).toBe(true);
      expect(lab.etlSource).toBeTruthy();
      expect(lab.etlSteps?.length).toBeGreaterThan(0);
      expect(lab.month2SetupCode).toBeTruthy();
      await ensureDataset(lab.datasetId);
      const m1 = await runEtlPipeline(engine, lab.etlSource!, lab.etlSteps!);
      expect(
        m1.ok,
        `ETL lab ${lab.id} month-1 failed: ${m1.ok ? "" : JSON.stringify(m1.error)}`,
      ).toBe(true);
      const m2 = await simulateMonth2Refresh(
        engine,
        lab.etlSource!,
        lab.etlSteps!,
        lab.month2SetupCode!,
      );
      expect(
        m2.ok,
        `ETL lab ${lab.id} month-2 failed: ${m2.ok ? "" : JSON.stringify(m2.error)}`,
      ).toBe(true);
    }

    for (const lab of engineLabs) {
      expect(catalog.hasCopy(lab.titleId)).toBe(true);
      await ensureDataset(lab.datasetId);
      if (lab.engineSubtype === "heap") {
        const res = await runHeapLab(engine, lab.heapCode!);
        expect(res.ok, `Heap lab ${lab.id} failed`).toBe(true);
      } else if (lab.engineSubtype === "debugger") {
        const res = await runStepDebugger(engine, lab.debugCode!);
        expect(res.ok, `Debugger lab ${lab.id} failed`).toBe(true);
      } else if (lab.benchmarkConfig) {
        const res = await runComplexityComparison(
          engine,
          lab.benchmarkConfig.setup,
          lab.benchmarkConfig.slowCode,
          lab.benchmarkConfig.fastCode,
          lab.benchmarkConfig.sizes,
        );
        expect(res.ok, `Benchmark lab ${lab.id} failed`).toBe(true);
      } else if (lab.sensitivityConfig) {
        const res = await buildSensitivityGrid(engine, lab.sensitivityConfig);
        expect(res.ok, `Sensitivity lab ${lab.id} failed`).toBe(true);
      }
    }
  }, 180_000);

  it("includes 4 capstones whose reference solutions score ★3 and round-trip .py/.ipynb", async () => {
    const capstones = catalog.capstones();
    expect(capstones.length).toBeGreaterThanOrEqual(4);

    for (const cap of capstones) {
      expect(catalog.hasCopy(cap.titleId)).toBe(true);
      expect(catalog.hasCopy(cap.subtitleId)).toBe(true);
      expect(catalog.hasCopy(cap.briefId)).toBe(true);
      expect(cap.tasks.length).toBeGreaterThanOrEqual(2);

      await ensureDataset(cap.datasetId);
      const ds = catalog.dataset(cap.datasetId);

      for (const t of cap.tasks) {
        expect(catalog.hasCopy(t.titleId)).toBe(true);
        expect(catalog.hasCopy(t.briefId)).toBe(true);
        const rep = await gradeSubmission(t.gradingSpec, t.gradingSpec.referenceCode, {
          engine,
          dataset: ds,
          seed: `cap:${cap.id}:${t.id}`,
          attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
        });
        expect(
          rep.stars,
          `Capstone ${cap.id}/${t.id} failed ★3: ${JSON.stringify(rep.diagnostics)}`,
        ).toBe(3);
      }

      const bundle = {
        title: catalog.copy(cap.titleId),
        capstoneSlug: cap.slug,
        cells: cap.tasks.map((t) => ({
          id: t.id,
          kind: "code" as const,
          source: t.gradingSpec.referenceCode,
        })),
      };

      const pyText = exportPythonScript(bundle);
      const pyImp = await importPythonOrNotebook(pyText, `${cap.slug}.py`, engine);
      expect(pyImp.ok, `Capstone ${cap.slug} .py import failed`).toBe(true);

      const ipynbText = exportJupyterNotebook(bundle);
      const nbImp = await importPythonOrNotebook(ipynbText, `${cap.slug}.ipynb`, engine);
      expect(nbImp.ok, `Capstone ${cap.slug} .ipynb import failed`).toBe(true);
    }
  }, 180_000);
});
