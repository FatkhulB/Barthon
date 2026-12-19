import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { content } from "@/data";
import type {
  DeepLessonSpec,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { createCatalog } from "@/lib/catalog";
import { RADAR_AXES } from "@/lib/progress";
import {
  buildSeedMutations,
  createNodeEngine,
  gradeSubmission,
  validateAntiSpoiler,
  type DatasetSpec,
  type PythonEngine,
  type SeedKind,
} from "@/lib/python";

const ENGINE_COPY_CODES = [
  // D1 — Equivalence & Execution
  "D1_EMPTY_CODE",
  "D1_BLOCKED",
  "D1_REFERENCE_ERROR",
  "D1_TIMEOUT",
  "D1_SYNTAX_ERROR",
  "D1_RUNTIME_ERROR",
  "D1_STDOUT_MISMATCH",
  "D1_TYPE_MISMATCH",
  "D1_VALUE_MISMATCH",
  "D1_EXPECTED_DATAFRAME",
  "D1_CALLABLE_MISMATCH",
  "D1_DATAFRAME_COLUMN_COUNT_MISMATCH",
  "D1_DATAFRAME_COLUMN_MISMATCH",
  "D1_DATAFRAME_COLUMN_ORDER_MISMATCH",
  "D1_DATAFRAME_ROW_COUNT_MISMATCH",
  "D1_ORDER_MISMATCH",
  "D1_ROW_VALUE_MISMATCH",
  "D1_HIDDEN_SEED_FAILED",
  "D1_STATE_CHECK_ERROR",
  "D1_STATE_CHECK_MISMATCH",
  // D2 — AST Structure & Anti-Hardcode
  "D2_PARSE_FAILED",
  "D2_ONLY_CONSTANTS_HARDCODE",
  "D2_MISSING_DATASET_REF",
  "D2_MISSING_CALLABLE_DEF",
  "D2_MISSING_REQUIRED_CONSTRUCT",
  "D2_FORBIDDEN_CONSTRUCT",
  // D3 — Invariance & Non-Mutation
  "D3_SKIPPED_SYNTAX_ERROR",
  "D3_INPUT_MUTATED",
  "D3_REFERENCE_ERROR",
  "D3_ORDER_NOT_INVARIANT",
  "D3_FANOUT_NOT_INVARIANT",
  // D4 — Pythonic Hygiene & PEP-8
  "D4_PARSE_FAILED",
  "D4_BARE_EXCEPT",
  "D4_MUTABLE_DEFAULT",
  "D4_EQ_NONE",
  "D4_NAN_EQUALITY",
  "D4_RANGE_LEN",
  "D4_SHADOWED_BUILTIN",
  "D4_DEEP_IF",
  // D5 — Complexity & Vectorization
  "D5_STAGE3_HINT_CAP",
  "D5_ATTEMPTS_OVER_TARGET",
  "D5_FORBID_ITERROWS",
  "D5_METRICS_UNAVAILABLE",
  "D5_OP_BUDGET_EXCEEDED",
  "D5_COMPLEXITY_GROWTH_EXCEEDED",
  // Sensei Hint Ladder
  "SENSEI_S1_SYNTAX",
  "SENSEI_S1_ANTI_HARDCODE",
  "SENSEI_S1_NONE_NAN",
  "SENSEI_S1_IS_NONE",
  "SENSEI_S1_MUTABLE_DEFAULT",
  "SENSEI_S1_SPECIFIC_EXCEPT",
  "SENSEI_S1_SHADOWED_BUILTIN",
  "SENSEI_S1_ENUMERATE",
  "SENSEI_S1_FLAT_CONDITIONS",
  "SENSEI_S1_PRESERVE_INPUTS",
  "SENSEI_S1_FANOUT",
  "SENSEI_S1_DETERMINISTIC_ORDER",
  "SENSEI_S1_COMPLEXITY_VECTORIZE",
  "SENSEI_S1_MISSING_CONSTRUCT",
  "SENSEI_S1_DATAFRAME_SHAPE",
  "SENSEI_S1_EMPTY_START",
  "SENSEI_S1_CHECK_LOGIC",
  "SENSEI_S2_STRUCTURE_AND_METHODS",
  "SENSEI_S3_SKELETON_TEMPLATE",
  // Execution X-Ray Keys
  "xray.line",
  "xray.call",
  "xray.return",
  "xray.exception",
  "xray.dataframe_transform",
  "xray.assign",
  "xray.stdout",
  "xray.step_limit",
  // Structure Preview Badge Keys
  "mutability.list_mutable",
  "mutability.tuple_immutable",
  "mutability.set_unique_mutable",
  "venn.inner",
  "venn.left",
  "venn.right",
  "venn.outer",
  "null_check.is_none",
  "null_check.is_not_none",
  "null_check.eq_none",
  "null_check.neq_none",
  "sort.asc",
  "sort.desc",
  "slice.forward",
  "slice.step",
  "slice.reverse",
] as const;

function collectFilesRecursive(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursive(full));
    } else if (entry.isFile() && /\.(ts|tsx|mjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function assertCopyKeyResolves(
  catalog: ReturnType<typeof createCatalog>,
  id: string,
  params?: Record<string, string | number>,
  label = id,
  allowTemplatePlaceholders = false,
): string {
  expect(content.copy[id], `Copy key missing for ${label}: ${id}`).toBeTypeOf(
    "string",
  );
  const resolved = catalog.copy(id, params);
  expect(
    resolved.trim().length,
    `Resolved copy empty for ${label}: ${id}`,
  ).toBeGreaterThan(0);
  if (!allowTemplatePlaceholders) {
    expect(
      /\{\{[a-zA-Z0-9_]+\}\}/.test(resolved),
      `Unresolved placeholder in copy "${id}" for ${label}: ${resolved}`,
    ).toBe(false);
  }
  return resolved;
}

function assertDeepLessonValid(
  catalog: ReturnType<typeof createCatalog>,
  missionId: string,
  deep: DeepLessonSpec,
): void {
  assertCopyKeyResolves(
    catalog,
    deep.conceptOverviewId,
    undefined,
    `${missionId}.conceptOverviewId`,
  );
  assertCopyKeyResolves(
    catalog,
    deep.mathSection.titleId,
    undefined,
    `${missionId}.mathSection.titleId`,
  );
  expect(deep.mathSection.equationDisplay.trim().length).toBeGreaterThan(3);
  expect(deep.mathSection.variables.length).toBeGreaterThanOrEqual(1);
  for (const v of deep.mathSection.variables) {
    expect(v.symbol.trim().length).toBeGreaterThan(0);
    expect(v.pythonRef.trim().length).toBeGreaterThan(0);
    assertCopyKeyResolves(
      catalog,
      v.meaningId,
      undefined,
      `${missionId}.variable.${v.symbol}`,
    );
  }
  assertCopyKeyResolves(
    catalog,
    deep.mathSection.workedExampleId,
    undefined,
    `${missionId}.workedExampleId`,
  );

  expect(deep.pythonMapping.patternCode.trim().length).toBeGreaterThan(3);
  expect(deep.pythonMapping.syntaxBreakdown.length).toBeGreaterThanOrEqual(1);
  for (const item of deep.pythonMapping.syntaxBreakdown) {
    expect(item.syntax.trim().length).toBeGreaterThan(0);
    expect(item.example.trim().length).toBeGreaterThan(0);
    assertCopyKeyResolves(
      catalog,
      item.roleId,
      undefined,
      `${missionId}.syntax.${item.syntax}`,
    );
  }
  expect(
    deep.pythonMapping.stepByStepExecutionId.length,
  ).toBeGreaterThanOrEqual(1);
  for (const stepId of deep.pythonMapping.stepByStepExecutionId) {
    assertCopyKeyResolves(catalog, stepId, undefined, `${missionId}.stepExec`);
  }

  assertCopyKeyResolves(
    catalog,
    deep.whyUseThis.reasonId,
    undefined,
    `${missionId}.whyUseThis.reasonId`,
  );
  assertCopyKeyResolves(
    catalog,
    deep.whyUseThis.comparison.badWayLabelId,
    undefined,
    `${missionId}.badWayLabelId`,
  );
  expect(
    deep.whyUseThis.comparison.badWayExample.trim().length,
  ).toBeGreaterThan(2);
  assertCopyKeyResolves(
    catalog,
    deep.whyUseThis.comparison.goodWayLabelId,
    undefined,
    `${missionId}.goodWayLabelId`,
  );
  expect(
    deep.whyUseThis.comparison.goodWayExample.trim().length,
  ).toBeGreaterThan(2);
  assertCopyKeyResolves(
    catalog,
    deep.whyUseThis.comparison.verdictId,
    undefined,
    `${missionId}.verdictId`,
  );
  expect(deep.whyUseThis.realWorldUseCasesId.length).toBeGreaterThanOrEqual(1);
  for (const ucId of deep.whyUseThis.realWorldUseCasesId) {
    assertCopyKeyResolves(catalog, ucId, undefined, `${missionId}.useCase`);
  }
  assertCopyKeyResolves(
    catalog,
    deep.whyUseThis.commonPitfallId,
    undefined,
    `${missionId}.commonPitfallId`,
  );
}

function normalizeCodeForCompare(code: string): string {
  return code.trim().replace(/\s+/g, " ");
}

function assertMissionMetadataAndCopy(
  catalog: ReturnType<typeof createCatalog>,
  mission: MissionSpec,
  parentMission?: MissionSpec,
): void {
  expect(mission.id.trim().length).toBeGreaterThan(0);
  expect(mission.slug.trim().length).toBeGreaterThan(0);
  expect(mission.gradingSpec.referenceCode.trim().length).toBeGreaterThan(5);
  expect(mission.gradingSpec.hiddenSeeds.length).toBeGreaterThanOrEqual(1);
  expect(mission.conceptKeys.length).toBeGreaterThanOrEqual(1);
  expect(mission.steps.length).toBeGreaterThanOrEqual(1);
  expect(
    normalizeCodeForCompare(mission.starterCode),
    `Mission ${mission.id} starterCode must not equal referenceCode`,
  ).not.toBe(normalizeCodeForCompare(mission.gradingSpec.referenceCode));

  if (mission.steps.length === 1) {
    expect(
      mission.steps[0].expectedCode,
      `Mission ${mission.id} single step expectedCode must match referenceCode`,
    ).toBe(mission.gradingSpec.referenceCode);
  }

  const ds = catalog.dataset(mission.datasetId);
  const varSet = new Set([
    ...ds.tables.map((t) => t.name),
    ...ds.variables.map((v) => v.name),
  ]);

  const weightSum = RADAR_AXES.reduce(
    (sum, axis) => sum + (mission.skillWeights[axis] ?? 0),
    0,
  );
  expect(weightSum, `Mission ${mission.id} skillWeights sum`).toBeCloseTo(
    1.0,
    9,
  );
  expect(Object.keys(mission.skillWeights).sort()).toEqual(
    [...RADAR_AXES].sort(),
  );

  assertCopyKeyResolves(
    catalog,
    mission.titleId,
    mission.copyParams,
    `${mission.id}.titleId`,
  );
  assertCopyKeyResolves(
    catalog,
    mission.subtitleId,
    mission.copyParams,
    `${mission.id}.subtitleId`,
  );
  assertCopyKeyResolves(
    catalog,
    mission.briefId,
    mission.copyParams,
    `${mission.id}.briefId`,
  );

  assertDeepLessonValid(catalog, mission.id, mission.deepLesson);

  for (const step of mission.steps) {
    expect(step.targetConstruct.trim().length).toBeGreaterThan(0);
    expect(step.expectedCode.trim().length).toBeGreaterThan(3);
    if (step.targetDatasetVar) {
      expect(
        varSet.has(step.targetDatasetVar),
        `${mission.id}.${step.id} targetDatasetVar "${step.targetDatasetVar}" not in dataset "${ds.id}"`,
      ).toBe(true);
    }

    if (parentMission && parentMission.steps[0]) {
      const parentStep = parentMission.steps[0];
      expect(
        step.actionHeadlineId,
        `${mission.id} inherited parent actionHeadlineId`,
      ).not.toBe(parentStep.actionHeadlineId);
      expect(
        step.whyOperationId,
        `${mission.id} inherited parent whyOperationId`,
      ).not.toBe(parentStep.whyOperationId);
      expect(
        step.workedExampleId,
        `${mission.id} inherited parent workedExampleId`,
      ).not.toBe(parentStep.workedExampleId);
      expect(
        step.pitfallWarningId,
        `${mission.id} inherited parent pitfallWarningId`,
      ).not.toBe(parentStep.pitfallWarningId);
      expect(
        step.realWorldUseCaseId,
        `${mission.id} inherited parent realWorldUseCaseId`,
      ).not.toBe(parentStep.realWorldUseCaseId);
      expect(
        step.executionStepsId,
        `${mission.id} inherited parent executionStepsId`,
      ).not.toEqual(parentStep.executionStepsId);
      expect(
        step.tokenExplanations,
        `${mission.id} inherited parent tokenExplanations`,
      ).not.toEqual(parentStep.tokenExplanations);
    }

    assertCopyKeyResolves(
      catalog,
      step.actionHeadlineId,
      mission.copyParams,
      `${mission.id}.${step.id}.actionHeadlineId`,
    );
    assertCopyKeyResolves(
      catalog,
      step.whyOperationId,
      mission.copyParams,
      `${mission.id}.${step.id}.whyOperationId`,
    );
    assertCopyKeyResolves(
      catalog,
      step.workedExampleId,
      mission.copyParams,
      `${mission.id}.${step.id}.workedExampleId`,
    );
    assertCopyKeyResolves(
      catalog,
      step.pitfallWarningId,
      mission.copyParams,
      `${mission.id}.${step.id}.pitfallWarningId`,
    );
    assertCopyKeyResolves(
      catalog,
      step.realWorldUseCaseId,
      mission.copyParams,
      `${mission.id}.${step.id}.realWorldUseCaseId`,
    );
    for (const execId of step.executionStepsId) {
      assertCopyKeyResolves(
        catalog,
        execId,
        mission.copyParams,
        `${mission.id}.${step.id}.exec`,
      );
    }
    for (const tok of step.tokenExplanations) {
      assertCopyKeyResolves(
        catalog,
        tok.roleId,
        mission.copyParams,
        `${mission.id}.${step.id}.tok.${tok.token}`,
      );
    }
    expect(step.staticHints).toHaveLength(3);
    for (const hintId of step.staticHints) {
      assertCopyKeyResolves(
        catalog,
        hintId,
        mission.copyParams,
        `${mission.id}.${step.id}.hint`,
      );
    }
  }
}

describe("Barthon Curriculum & Catalog Integrity", () => {
  const catalog = createCatalog(content);
  let engine: PythonEngine;
  let activeDatasetId: string | null = null;

  beforeAll(async () => {
    engine = await createNodeEngine();
  }, 60_000);

  afterAll(async () => {
    if (engine) {
      await engine.dispose();
    }
  });

  async function ensureDataset(ds: DatasetSpec): Promise<void> {
    if (activeDatasetId !== ds.id) {
      await engine.reset(ds);
      activeDatasetId = ds.id;
    }
  }

  it("enforces architectural boundaries: zero src/data imports, zero UI prose, and zero legacy product terms in src/lib/**", () => {
    const libRoot = path.resolve(process.cwd(), "src/lib");
    const catalogRoot = path.resolve(process.cwd(), "src/lib/catalog");
    const catalogFiles = collectFilesRecursive(catalogRoot);
    expect(catalogFiles.length).toBeGreaterThan(0);

    for (const file of catalogFiles) {
      const text = fs.readFileSync(file, "utf8");
      expect(
        /@\/data|\.\.\/data/.test(text),
        `Catalog file ${file} must never import from src/data`,
      ).toBe(false);
    }

    const libFiles = collectFilesRecursive(libRoot).filter(
      (f) => !f.includes(`${path.sep}__tests__${path.sep}`),
    );
    const bannedTerms = /\b(barcell|barquery|legacy-sql)\b/i;
    const indonesianProseHints =
      /\b(silakan|kesalahan|jalani|tampilkan|berhasil|gagal memuat|periksa kembali)\b/i;

    for (const file of libFiles) {
      const text = fs.readFileSync(file, "utf8");
      expect(
        bannedTerms.test(text),
        `File ${file} contains banned legacy term`,
      ).toBe(false);
      expect(
        indonesianProseHints.test(text),
        `Engine/library file ${file} must not contain Indonesian UI prose`,
      ).toBe(false);
    }
  });

  it("provides valid tiers, unique mission/branch ids, and complete Indonesian diagnostic/UI copy", () => {
    const tiers = catalog.listTiers();
    expect(tiers.length).toBe(6);
    for (const t of tiers) {
      assertCopyKeyResolves(
        catalog,
        t.titleId,
        undefined,
        `tier.${t.tier}.titleId`,
      );
      assertCopyKeyResolves(
        catalog,
        t.taglineId,
        undefined,
        `tier.${t.tier}.taglineId`,
      );
    }

    for (const code of ENGINE_COPY_CODES) {
      assertCopyKeyResolves(
        catalog,
        code,
        undefined,
        `diagnostic.${code}`,
        true,
      );
    }

    const tier0Missions = catalog.listMissions(0);
    expect(tier0Missions).toHaveLength(5);
    expect(tier0Missions.map((m) => m.moduleCode)).toEqual([
      "0.1",
      "0.2",
      "0.3",
      "0.4",
      "0.5",
    ]);
    expect(tier0Missions.find((m) => m.moduleCode === "0.5")?.isBoss).toBe(
      true,
    );
    for (const m of tier0Missions.filter((x) => x.moduleCode !== "0.5")) {
      expect(m.isBoss).toBe(false);
    }

    const seenBranchIds = new Set<string>();
    const seenMissionIds = new Set<string>();

    for (const mission of content.missions) {
      expect(
        seenMissionIds.has(mission.id),
        `Duplicate mission id: ${mission.id}`,
      ).toBe(false);
      seenMissionIds.add(mission.id);

      expect(catalog.get(mission.id)?.id).toBe(mission.id);
      expect(catalog.get(mission.slug)?.id).toBe(mission.id);
      expect(catalog.deepLesson(mission.id)).toEqual(mission.deepLesson);
      expect(catalog.dataset(mission.datasetId).id).toBe(mission.datasetId);

      assertMissionMetadataAndCopy(catalog, mission);

      const variants = catalog.variants(mission.id);
      expect(
        variants.length,
        `Mission ${mission.id} must have >= 4 static branches`,
      ).toBeGreaterThanOrEqual(4);

      const labels = variants.map((v) => v.difficultyLabel);
      expect(labels).toContain("Dasar");
      expect(labels).toContain("Variasi");
      expect(labels).toContain("Kompleks");
      expect(labels).toContain("Mastery");

      for (const branch of variants) {
        expect(
          seenBranchIds.has(branch.branchId),
          `Duplicate branchId: ${branch.branchId}`,
        ).toBe(false);
        seenBranchIds.add(branch.branchId);
        expect(branch.parentMissionId).toBe(mission.id);
        assertCopyKeyResolves(
          catalog,
          branch.complexityNoteId,
          branch.mission.copyParams,
          `${branch.branchId}.complexityNoteId`,
        );
        expect(catalog.get(branch.branchId)).toBeDefined();
        assertMissionMetadataAndCopy(
          catalog,
          branch.mission,
          branch.branchIndex > 1 ? mission : undefined,
        );
      }
    }
  });

  it("loads all 10 datasets cleanly in CPython, respects requiresPandas, and supports all SeedKinds", async () => {
    const expectedIds = [
      "warung-kas",
      "kafe-pos",
      "toko-retail",
      "marketplace-bank",
      "hr-payroll",
      "gudang-stok",
      "kpr-finance",
      "org-hierarchy",
      "json-events",
      "branch-sales",
    ];
    expect(content.datasets.length).toBeGreaterThanOrEqual(10);
    for (const id of expectedIds) {
      expect(
        content.datasets.some((d) => d.id === id),
        `Missing dataset: ${id}`,
      ).toBe(true);
    }

    const allSeedKinds: SeedKind[] = [
      "extra_rows",
      "none_nan",
      "duplicate_keys",
      "dirty_text",
      "empty_input",
      "extreme_outlier",
      "shuffle_order",
      "fanout",
    ];

    for (const ds of content.datasets) {
      if (ds.id === "branch-sales") {
        expect(ds.requiresPandas).toBe(true);
      } else {
        expect(Boolean(ds.requiresPandas)).toBe(false);
      }

      await ensureDataset(ds);
      for (const v of ds.variables) {
        const check = await engine.run(`len(${v.name})`, { exprOnly: true });
        expect(
          check.ok,
          `Dataset ${ds.id} variable ${v.name} check failed`,
        ).toBe(true);
      }

      const mutations = buildSeedMutations(ds, allSeedKinds, `check:${ds.id}`);
      for (const mutation of mutations) {
        if (!mutation.setupCode.trim()) continue;
        const fork = await engine.fork(mutation);
        try {
          const firstVar = ds.variables[0]?.name ?? ds.tables[0]?.name;
          if (firstVar) {
            const check = await fork.run(`len(${firstVar})`, {
              exprOnly: true,
            });
            expect(
              check.ok,
              `Dataset ${ds.id} seed ${mutation.kind} failed on fork`,
            ).toBe(true);
          }
        } finally {
          await fork.dispose();
        }
      }
    }
  }, 60_000);

  it("grades every mission and static branch referenceCode as ★3 with anti-spoiler safe hints", async () => {
    const targets: Array<{ label: string; mission: MissionSpec }> = [];
    const seenMissionRef = new Set<string>();

    for (const mission of content.missions) {
      seenMissionRef.add(mission.id);
      targets.push({ label: mission.id, mission });
      for (const branch of catalog.variants(mission.id)) {
        if (!seenMissionRef.has(branch.mission.id)) {
          targets.push({ label: branch.branchId, mission: branch.mission });
        }
      }
    }

    for (const { label, mission } of targets) {
      const ds = catalog.dataset(mission.datasetId);
      await ensureDataset(ds);

      const report = await gradeSubmission(
        mission.gradingSpec,
        mission.gradingSpec.referenceCode,
        {
          engine,
          dataset: ds,
          seed: `integrity:${label}`,
          attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
        },
      );

      expect(
        report.stars,
        `${label} referenceCode failed ★3: ${JSON.stringify(report.diagnostics)}`,
      ).toBe(3);
      expect(report.dims.D1.passed).toBe(true);
      expect(report.dims.D2.passed).toBe(true);
      expect(report.dims.D3.passed).toBe(true);
      expect(report.dims.D4.passed).toBe(true);
      expect(report.dims.D5.passed).toBe(true);

      for (const step of mission.steps) {
        for (const hintId of step.staticHints) {
          const hintText = catalog.copy(hintId, mission.copyParams);
          const spoiler = await validateAntiSpoiler(
            mission.gradingSpec,
            hintText,
            {
              engine,
              dataset: ds,
              seed: `spoiler:${label}`,
            },
          );
          expect(
            spoiler.leaked,
            `${label} ${step.id} hint ${hintId} leaked D1 solution`,
          ).toBe(false);
        }
      }
    }
  }, 120_000);

  it("generates deterministic dynamic(id, seed) branches that differ across seeds and score ★3", async () => {
    for (const mission of content.missions) {
      const d1a: MissionBranchSpec = catalog.dynamic(mission.id, "s1");
      const d1b: MissionBranchSpec = catalog.dynamic(mission.id, "s1");
      const d2: MissionBranchSpec = catalog.dynamic(mission.id, "s2");

      expect(d1a).toEqual(d1b);
      expect(d1a.isDynamic).toBe(true);
      expect(d1a).not.toEqual(d2);
      expect(catalog.dataset(d1a.mission.datasetId).setupCode).not.toBe(
        catalog.dataset(d2.mission.datasetId).setupCode,
      );

      for (const dyn of [d1a, d2]) {
        assertMissionMetadataAndCopy(catalog, dyn.mission, mission);
        const ds = catalog.dataset(dyn.mission.datasetId);
        await ensureDataset(ds);

        const report = await gradeSubmission(
          dyn.mission.gradingSpec,
          dyn.mission.gradingSpec.referenceCode,
          {
            engine,
            dataset: ds,
            seed: `dyn:${dyn.branchId}`,
            attempt: { hintStage: 0, durationMs: 400, attempts: 1 },
          },
        );
        expect(
          report.stars,
          `Dynamic branch ${dyn.branchId} failed ★3: ${JSON.stringify(report.diagnostics)}`,
        ).toBe(3);

        for (const step of dyn.mission.steps) {
          for (const hintId of step.staticHints) {
            const hintText = catalog.copy(hintId, dyn.mission.copyParams);
            const spoiler = await validateAntiSpoiler(
              dyn.mission.gradingSpec,
              hintText,
              {
                engine,
                dataset: ds,
                seed: `dyn-spoiler:${dyn.branchId}`,
              },
            );
            expect(spoiler.leaked).toBe(false);
          }
        }
      }
    }
  }, 120_000);

  it("rejects hardcoded constants and catches Tier 0 Python traps", async () => {
    const m01 = catalog.get("t0-01-variabel-aritmetika");
    expect(m01).toBeDefined();
    if (m01) {
      const ds = catalog.dataset(m01.datasetId);
      await ensureDataset(ds);
      const cheat = await gradeSubmission(
        m01.gradingSpec,
        `ringkasan = {"nama": "Kopi Tubruk", "margin_unit": 4500, "nilai_stok": 360000, "aktif": True}`,
        {
          engine,
          dataset: ds,
          seed: "cheat-01",
          attempt: { hintStage: 0, durationMs: 100, attempts: 1 },
        },
      );
      expect(cheat.stars).toBe(0);
      expect(cheat.dims.D1.passed).toBe(false);
      expect(cheat.dims.D2.passed).toBe(false);
    }

    const m02 = catalog.get("t0-02-pemdas-divmod");
    expect(m02).toBeDefined();
    if (m02) {
      const ds = catalog.dataset(m02.datasetId);
      await ensureDataset(ds);
      const noParens = await gradeSubmission(
        m02.gradingSpec,
        `p = produk_warung[0]\nkemasan = {\n  "lusin_penuh": p["stok"] // 12,\n  "sisa_satuan": p["stok"] % 12,\n  "rata_per_lusin": p["harga"] * p["stok"] / 12,\n  "margin_stok": p["harga"] - p["modal"] * p["stok"],\n}`,
        {
          engine,
          dataset: ds,
          seed: "trap-02-pemdas",
          attempt: { hintStage: 0, durationMs: 100, attempts: 1 },
        },
      );
      expect(noParens.dims.D1.passed).toBe(false);
      expect(noParens.stars).toBe(0);
    }

    const m03 = catalog.get("t0-03-teks-fstring");
    expect(m03).toBeDefined();
    if (m03) {
      const ds = catalog.dataset(m03.datasetId);
      await ensureDataset(ds);
      const noStrip = await gradeSubmission(
        m03.gradingSpec,
        `p = produk_warung[0]\nlabel_menu = f"{p['nama'].upper()} - Rp {p['harga']:,.0f}"`,
        {
          engine,
          dataset: ds,
          seed: "trap-03-strip",
          attempt: { hintStage: 0, durationMs: 100, attempts: 1 },
        },
      );
      expect(noStrip.dims.D1.passed).toBe(false);
      expect(noStrip.stars).toBe(0);
    }

    const m04 = catalog.get("t0-04-if-elif-logika");
    expect(m04).toBeDefined();
    if (m04) {
      const ds = catalog.dataset(m04.datasetId);
      await ensureDataset(ds);
      const badPrecedence = await gradeSubmission(
        m04.gradingSpec,
        `p = produk_warung[0]\nlayak_promo = p["kategori"] == "Minuman" or p["kategori"] == "Snack" and p["stok"] >= 50 and p["aktif"]\nif not p["aktif"]:\n    status_stok = "NONAKTIF"\nelif p["stok"] == 0:\n    status_stok = "HABIS"\nelif p["stok"] < 20:\n    status_stok = "MENIPIS"\nelse:\n    status_stok = "AMAN"\nhasil = {"layak_promo": layak_promo, "status_stok": status_stok}`,
        {
          engine,
          dataset: ds,
          seed: "trap-04-bool",
          attempt: { hintStage: 0, durationMs: 100, attempts: 1 },
        },
      );
      expect(badPrecedence.dims.D1.passed).toBe(false);
      expect(badPrecedence.stars).toBe(0);
    }
  }, 60_000);
});
