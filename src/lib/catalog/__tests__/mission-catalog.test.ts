import { describe, expect, it } from "vitest";
import { createCatalog, type CatalogContent, type MissionSpec } from "../index";

const baseMission: MissionSpec = {
  id: "m-test-1",
  tier: 0,
  moduleCode: "0.1",
  slug: "m-test-1",
  isBoss: false,
  titleId: "m.title",
  subtitleId: "m.sub",
  briefId: "m.brief",
  datasetId: "ds-1",
  starterCode: "total = 0",
  gradingSpec: {
    referenceCode: "total = sum(x['harga'] for x in items)",
    checkTarget: { kind: "variable", name: "total" },
    expectedOrderMatters: false,
    requiredConstructs: ["call:sum"],
    forbiddenConstructs: [],
    hiddenSeeds: ["extra_rows"],
  },
  steps: [
    {
      id: "s1",
      stepNumber: 1,
      kind: "type_code",
      targetConstruct: "sum()",
      expectedCode: "total = sum(x['harga'] for x in items)",
      actionHeadlineId: "m.h",
      whyOperationId: "m.w",
      workedExampleId: "m.ex",
      tokenExplanations: [],
      executionStepsId: ["m.e1"],
      pitfallWarningId: "m.pit",
      realWorldUseCaseId: "m.uc",
      staticHints: ["m.h1", "m.h2", "m.h3"],
    },
  ],
  deepLesson: {
    conceptOverviewId: "m.c",
    mathSection: {
      titleId: "m.mt",
      equationDisplay: "T = sum(harga_i)",
      variables: [{ symbol: "items", meaningId: "m.vm", pythonRef: "items" }],
      workedExampleId: "m.ex",
    },
    pythonMapping: {
      patternCode: "total = sum(x['harga'] for x in items)",
      syntaxBreakdown: [{ syntax: "sum()", roleId: "m.cr", example: "sum(...)" }],
      stepByStepExecutionId: ["m.e1"],
    },
    whyUseThis: {
      reasonId: "m.wr",
      comparison: {
        badWayLabelId: "m.bl",
        badWayExample: "total = 5000",
        goodWayLabelId: "m.gl",
        goodWayExample: "total = sum(x['harga'] for x in items)",
        verdictId: "m.vd",
      },
      realWorldUseCasesId: ["m.uc"],
      commonPitfallId: "m.pit",
    },
  },
  skillWeights: {
    corePython: 1,
    dataCleaning: 0,
    pandasAnalytics: 0,
    architecturePerformance: 0,
    speedShortcuts: 0,
    automationEtl: 0,
  },
  conceptKeys: ["py.sum"],
  estimatedMinutes: 3,
  tags: ["test"],
};

const syntheticContent: CatalogContent = {
  tiers: [
    {
      tier: 1,
      slug: "foundations",
      titleId: "t1.title",
      taglineId: "t1.tag",
      focusSkills: ["Decimal"],
      accentVar: "var(--color-ref-4)",
    },
    {
      tier: 0,
      slug: "zero",
      titleId: "t0.title",
      taglineId: "t0.tag",
      focusSkills: ["Variables"],
      accentVar: "var(--color-primary)",
    },
  ],
  datasets: [
    {
      id: "ds-1",
      title: "Sample Dataset",
      requiresPandas: false,
      setupCode: "items = [{'id': 1, 'harga': 5000}]",
      tables: [],
      variables: [{ name: "items", type: "list[dict]" }],
    },
  ],
  missions: [baseMission],
  branches: [
    {
      branchId: "m-test-1__b1",
      parentMissionId: "m-test-1",
      branchIndex: 1,
      difficultyLabel: "Dasar",
      complexityNoteId: "b1.note",
      mission: baseMission,
    },
  ],
  dynamicGenerators: {
    "m-test-1": (base, ds, seed) => ({
      branchId: `${base.id}__dyn_${seed}`,
      parentMissionId: base.id,
      branchIndex: 5,
      difficultyLabel: "Dinamis",
      complexityNoteId: "dyn.note",
      isDynamic: true,
      seed,
      datasetOverride: {
        ...ds,
        setupCode: `items = [{'id': 1, 'harga': 5000, 'tag': '${seed}'}]`,
      },
      mission: {
        ...base,
        id: `${base.id}__dyn_${seed}`,
        slug: `${base.id}__dyn_${seed}`,
        copyParams: { seed },
      },
    }),
  },
  copy: {
    "m.title": "Sample Title",
    "m.brief": "Seed {{seed}}",
  },
};

describe("createCatalog (pure injected MissionCatalog)", () => {
  it("lists tiers sorted by tier number, lists missions, and resolves copy parameters", () => {
    const catalog = createCatalog(syntheticContent);
    expect(catalog.listTiers().map((t) => t.tier)).toEqual([0, 1]);
    expect(catalog.listMissions(0)).toHaveLength(1);
    expect(catalog.listMissions(1)).toHaveLength(0);
    expect(catalog.get("m-test-1")?.id).toBe("m-test-1");
    expect(catalog.get("m-test-1__b1")?.id).toBe("m-test-1");
    expect(catalog.get("missing-id")).toBeUndefined();
    expect(catalog.variants("m-test-1")).toHaveLength(1);
    expect(catalog.variants("missing-id")).toEqual([]);
    expect(catalog.copy("m.brief", { seed: "alpha" })).toBe("Seed alpha");
    expect(catalog.hasCopy("m.title")).toBe(true);
    expect(catalog.hasCopy("missing.key")).toBe(false);
    expect(catalog.copy("missing.key")).toBe("missing.key");
  });

  it("derives dynamic branches and resolves dynamic datasets across catalog instances", () => {
    const c1 = createCatalog(syntheticContent);
    const c2 = createCatalog(syntheticContent);
    const dyn = c1.dynamic("m-test-1", "seed-xyz");
    const resolvedDs = c2.dataset(dyn.mission.datasetId);
    expect(resolvedDs.setupCode).toContain("seed-xyz");
    expect(() => c1.deepLesson("unknown")).toThrow();
    expect(() => c1.dataset("unknown")).toThrow();
    expect(() => c1.dynamic("unknown", "s")).toThrow();
  });

  it("returns empty defaults for unpopulated optional auxiliary sections", () => {
    const catalog = createCatalog(syntheticContent);
    expect(catalog.clinicCases()).toEqual([]);
    expect(catalog.clinicCase("none")).toBeUndefined();
    expect(catalog.dojoArenas()).toEqual([]);
    expect(catalog.placementQuestions()).toEqual([]);
    expect(catalog.drillCards()).toEqual([]);
    expect(catalog.careerLabs()).toEqual([]);
    expect(catalog.labs()).toEqual([]);
    expect(catalog.capstones()).toEqual([]);
    expect(catalog.capstone("none")).toBeUndefined();
    expect(catalog.playbook()).toEqual([]);
    expect(catalog.playbookEntry("none")).toBeUndefined();
  });
});
