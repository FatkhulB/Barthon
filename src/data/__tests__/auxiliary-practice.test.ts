import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import { createCatalog } from "@/lib/catalog";
import {
  createNodeEngine,
  gradeSubmission,
  type PythonEngine,
} from "@/lib/python";

describe("Auxiliary Practice Content Integrity (Task 9a)", () => {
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

  it("includes >= 14 clinic cases where brokenCode fails and fixedCode passes >= ★2", async () => {
    const cases = catalog.clinicCases();
    expect(cases.length).toBeGreaterThanOrEqual(14);
    const slugs = new Set<string>();
    for (const c of cases) {
      expect(slugs.has(c.slug)).toBe(false);
      slugs.add(c.slug);
      expect(catalog.hasCopy(c.titleId)).toBe(true);
      expect(catalog.hasCopy(c.symptomId)).toBe(true);
      expect(catalog.hasCopy(c.rootCauseQuestion.promptId)).toBe(true);
      expect(catalog.hasCopy(c.rootCauseQuestion.explanationId)).toBe(true);
      expect(c.rootCauseQuestion.optionsIds.length).toBeGreaterThanOrEqual(3);
      for (const opt of c.rootCauseQuestion.optionsIds) {
        expect(catalog.hasCopy(opt)).toBe(true);
      }

      const ds = catalog.dataset(c.datasetId);
      await ensureDataset(c.datasetId);
      const broken = await gradeSubmission(c.gradingSpec, c.brokenCode, {
        engine,
        dataset: ds,
        seed: `clinic-broken:${c.id}`,
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      });
      expect(
        broken.stars,
        `Clinic ${c.id} brokenCode unexpectedly scored ${broken.stars}`,
      ).toBeLessThan(3);
      expect(
        !broken.dims.D1.passed ||
          !broken.dims.D2.passed ||
          !broken.dims.D3.passed ||
          !broken.dims.D4.passed ||
          !broken.dims.D5.passed,
        `Clinic ${c.id} brokenCode passed all dims`,
      ).toBe(true);

      const fixed = await gradeSubmission(c.gradingSpec, c.fixedCode, {
        engine,
        dataset: ds,
        seed: `clinic-fixed:${c.id}`,
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      });
      expect(
        fixed.stars,
        `Clinic ${c.id} fixedCode failed: ${JSON.stringify(fixed.diagnostics)}`,
      ).toBeGreaterThanOrEqual(2);
    }
  }, 120_000);

  it("includes >= 6 dojo arenas with Win and macOS keymaps", () => {
    const arenas = catalog.dojoArenas();
    expect(arenas.length).toBeGreaterThanOrEqual(6);
    let shortcutCount = 0;
    for (const a of arenas) {
      expect(catalog.hasCopy(a.titleId)).toBe(true);
      expect(catalog.hasCopy(a.subtitleId)).toBe(true);
      expect(a.prompts.length).toBeGreaterThanOrEqual(3);
      for (const p of a.prompts) {
        expect(catalog.hasCopy(p.instructionId)).toBe(true);
        expect(catalog.hasCopy(p.contextHintId)).toBe(true);
        if (p.kind === "shortcut") {
          shortcutCount++;
          expect(p.winCombo?.length).toBeGreaterThan(0);
          expect(p.macCombo?.length).toBeGreaterThan(0);
          expect(p.displayWin).toBeTruthy();
          expect(p.displayMac).toBeTruthy();
        }
      }
    }
    expect(shortcutCount).toBeGreaterThan(0);
  });

  it("includes exactly 8 placement questions across tiers scoring ★3", async () => {
    const qs = catalog.placementQuestions();
    expect(qs.length).toBe(8);
    for (let i = 1; i < qs.length; i++) {
      expect(qs[i].difficultyRank).toBeGreaterThan(qs[i - 1].difficultyRank);
    }
    for (const q of qs) {
      expect(catalog.hasCopy(q.promptId)).toBe(true);
      await ensureDataset(q.datasetId);
      const rep = await gradeSubmission(q.gradingSpec, q.gradingSpec.referenceCode, {
        engine,
        dataset: catalog.dataset(q.datasetId),
        seed: `place:${q.id}`,
        attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
      });
      expect(
        rep.stars,
        `Placement ${q.id} failed ★3: ${JSON.stringify(rep.diagnostics)}`,
      ).toBe(3);
    }
  }, 60_000);

  it("includes >= 60 drill cards whose conceptKeys resolve", () => {
    const cards = catalog.drillCards();
    expect(cards.length).toBeGreaterThanOrEqual(60);
    const knownConcepts = new Set<string>();
    for (const m of catalog.listMissions()) {
      for (const ck of m.conceptKeys) knownConcepts.add(ck);
    }
    for (const c of cards) {
      expect(knownConcepts.has(c.conceptKey), `Unknown conceptKey ${c.conceptKey}`).toBe(true);
      expect(catalog.hasCopy(c.promptId)).toBe(true);
      expect(catalog.hasCopy(c.answerRevealId)).toBe(true);
      expect(catalog.hasCopy(c.explanationId)).toBe(true);
    }
  });

  it("includes 4 career labs with 3 graded challenges each (12 total) scoring ★3", async () => {
    const labs = catalog.careerLabs();
    expect(labs.length).toBe(4);
    let total = 0;
    for (const lab of labs) {
      expect(catalog.hasCopy(lab.titleId)).toBe(true);
      expect(catalog.hasCopy(lab.subtitleId)).toBe(true);
      expect(lab.challenges.length).toBe(3);
      for (const ch of lab.challenges) {
        total++;
        expect(catalog.hasCopy(ch.titleId)).toBe(true);
        expect(catalog.hasCopy(ch.briefId)).toBe(true);
        await ensureDataset(ch.datasetId);
        const rep = await gradeSubmission(ch.gradingSpec, ch.gradingSpec.referenceCode, {
          engine,
          dataset: catalog.dataset(ch.datasetId),
          seed: `career:${ch.id}`,
          attempt: { hintStage: 0, durationMs: 200, attempts: 1 },
        });
        expect(
          rep.stars,
          `Career challenge ${ch.id} failed ★3: ${JSON.stringify(rep.diagnostics)}`,
        ).toBe(3);
      }
    }
    expect(total).toBe(12);
  }, 120_000);
});
