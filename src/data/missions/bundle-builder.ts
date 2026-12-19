import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
  MissionStepSpec,
} from "@/data/types";
import type { RadarAxis } from "@/lib/progress";
import {
  hashSeed,
  mulberry32,
  type DatasetSpec,
  type GradingSpec,
} from "@/lib/python";
import { makeDasarBranch, makeStaticBranch } from "./helpers";
import { buildDynamicWarungDataset, formatSeedTag } from "./t0/dynamic-helpers";

export interface CompactMissionDef {
  id: string;
  tier: 1 | 2 | 3 | 4 | 5;
  moduleCode: string;
  isBoss?: boolean;
  datasetId: string;
  title: string;
  subtitle: string;
  brief: string;
  starterCode: string;
  refCode: string;
  gradingSpec: Omit<GradingSpec, "referenceCode">;
  targetDatasetVar: string;
  targetColumns: string[];
  logicDisplay: string;
  construct: string;
  hint1: string;
  hint2: string;
  hint3: string;
  pitfall: string;
  usecase: string;
  deepEquation: string;
  deepConcept: string;
  deepBad: string;
  deepGood: string;
  skillWeights: Record<RadarAxis, number>;
  conceptKeys: string[];
  estimatedMinutes: number;
  tags: string[];
  styleHints?: MissionSpec["styleHints"];
}

export interface CompactBranchDef {
  branchIndex: 2 | 3 | 4;
  difficultyLabel: "Variasi" | "Kompleks" | "Mastery";
  note: string;
  title: string;
  subtitle: string;
  brief: string;
  datasetId?: string;
  starterCode: string;
  refCode: string;
  gradingSpec: Omit<GradingSpec, "referenceCode">;
  targetDatasetVar: string;
  targetColumns: string[];
  logicDisplay: string;
  construct: string;
  hint1: string;
  hint2: string;
  hint3: string;
  pitfall: string;
  usecase: string;
  estimatedMinutes?: number;
  tags?: string[];
}

export interface CompactDynamicSpec {
  note: string;
  title: string;
  brief: string;
  construct: string;
  targetDatasetVar: string;
  targetColumns: string[];
  pitfall: string;
  usecase: string;
  hint1: string;
  hint2: string;
  hint3: string;
  buildVariant: (seed: string, baseDataset: DatasetSpec) => {
    params: Record<string, string | number>;
    datasetOverride: DatasetSpec;
    starterCode: string;
    refCode: string;
    logicDisplay: string;
  };
}

export interface CompactMissionBundle {
  def: CompactMissionDef;
  dasarNote: string;
  branches: [CompactBranchDef, CompactBranchDef, CompactBranchDef];
  dynamic: CompactDynamicSpec;
}

function register(
  copy: Record<string, string>,
  key: string,
  val: string,
): string {
  copy[key] = val;
  return key;
}

export function buildMissionBundle(
  bundle: CompactMissionBundle,
  copyOut: Record<string, string>,
): {
  mission: MissionSpec;
  branches: MissionBranchSpec[];
  dynamicGenerator: DynamicMissionGenerator;
} {
  const { def, dasarNote, branches: bDefs, dynamic } = bundle;
  const p = `t${def.tier}.m${def.moduleCode.replace(".", "_")}`;

  const k = (suffix: string, text: string) => register(copyOut, `${p}.${suffix}`, text);

  const step1: MissionStepSpec = {
    id: `${def.id}-s1`,
    stepNumber: 1,
    kind: "type_code",
    targetConstruct: def.construct,
    targetDatasetVar: def.targetDatasetVar,
    targetColumns: def.targetColumns,
    expectedCode: def.refCode,
    actionHeadlineId: k("s1.head", def.title),
    whyOperationId: k("s1.why", def.subtitle),
    logicDisplay: def.logicDisplay,
    workedExampleId: k("s1.work", def.logicDisplay),
    tokenExplanations: [
      {
        token: def.construct,
        roleId: k("s1.tok", `${def.construct} — ${def.subtitle}`),
      },
    ],
    executionStepsId: [
      k("s1.ex1", `Siapkan dan baca data dari \`${def.targetDatasetVar}\`.`),
      k("s1.ex2", `Terapkan pola \`${def.construct}\` lalu simpan ke target hasil.`),
    ],
    pitfallWarningId: k("s1.pit", def.pitfall),
    realWorldUseCaseId: k("s1.uc", def.usecase),
    staticHints: [
      k("s1.h1", def.hint1),
      k("s1.h2", def.hint2),
      k("s1.h3", def.hint3),
    ],
  };

  const mission: MissionSpec = {
    id: def.id,
    tier: def.tier,
    moduleCode: def.moduleCode,
    slug: def.id,
    isBoss: Boolean(def.isBoss),
    titleId: k("title", def.title),
    subtitleId: k("subtitle", def.subtitle),
    briefId: k("brief", def.brief),
    datasetId: def.datasetId,
    starterCode: def.starterCode,
    styleHints: def.styleHints,
    gradingSpec: { ...def.gradingSpec, referenceCode: def.refCode },
    steps: [step1],
    deepLesson: {
      conceptOverviewId: k("deep.concept", def.deepConcept),
      mathSection: {
        titleId: k("deep.mathT", `Model & Logika: ${def.title}`),
        equationDisplay: def.deepEquation,
        variables: [
          {
            symbol: def.targetDatasetVar,
            meaningId: k("deep.var", `Sumber data utama \`${def.targetDatasetVar}\` (${def.targetColumns.join(", ")}).`),
            pythonRef: def.targetDatasetVar,
          },
        ],
        workedExampleId: k("deep.work", def.logicDisplay),
      },
      pythonMapping: {
        patternCode: def.refCode,
        syntaxBreakdown: [
          {
            syntax: def.construct,
            roleId: k("deep.syn", def.subtitle),
            example: def.construct,
          },
        ],
        stepByStepExecutionId: [
          k("deep.e1", `Baca input dari \`${def.targetDatasetVar}\` tanpa mengubah objek asal.`),
          k("deep.e2", `Jalankan logika \`${def.construct}\` secara deterministik.`),
        ],
      },
      whyUseThis: {
        reasonId: k("deep.why", def.usecase),
        comparison: {
          badWayLabelId: k("deep.badL", "Pendekatan rapuh / tidak idiomatik"),
          badWayExample: def.deepBad,
          goodWayLabelId: k("deep.goodL", "Pendekatan Pythonic & aman"),
          goodWayExample: def.deepGood,
          verdictId: k("deep.verd", def.pitfall),
        },
        realWorldUseCasesId: [k("deep.uc1", def.usecase)],
        commonPitfallId: k("deep.pit", def.pitfall),
      },
    },
    skillWeights: def.skillWeights,
    conceptKeys: def.conceptKeys,
    estimatedMinutes: def.estimatedMinutes,
    tags: def.tags,
  };

  const b1 = makeDasarBranch(mission, k("b1.note", dasarNote));

  const extraBranches = bDefs.map((b) => {
    const bp = `b${b.branchIndex}`;
    return makeStaticBranch({
      base: mission,
      branchIndex: b.branchIndex,
      difficultyLabel: b.difficultyLabel,
      complexityNoteId: k(`${bp}.note`, b.note),
      titleId: k(`${bp}.title`, b.title),
      subtitleId: k(`${bp}.sub`, b.subtitle),
      briefId: k(`${bp}.brief`, b.brief),
      datasetId: b.datasetId,
      starterCode: b.starterCode,
      gradingSpec: { ...b.gradingSpec, referenceCode: b.refCode },
      step: {
        kind: "type_code",
        targetConstruct: b.construct,
        targetDatasetVar: b.targetDatasetVar,
        targetColumns: b.targetColumns,
        expectedCode: b.refCode,
        actionHeadlineId: k(`${bp}.s1.h`, b.title),
        whyOperationId: k(`${bp}.s1.w`, b.subtitle),
        logicDisplay: b.logicDisplay,
        workedExampleId: k(`${bp}.s1.wk`, b.logicDisplay),
        tokenExplanations: [
          {
            token: b.construct,
            roleId: k(`${bp}.s1.t`, `${b.construct}: ${b.subtitle}`),
          },
        ],
        executionStepsId: [
          k(`${bp}.s1.e1`, `Baca data dari \`${b.targetDatasetVar}\`.`),
          k(`${bp}.s1.e2`, `Bangun output sesuai brief dengan \`${b.construct}\`.`),
        ],
        pitfallWarningId: k(`${bp}.s1.p`, b.pitfall),
        realWorldUseCaseId: k(`${bp}.s1.u`, b.usecase),
        staticHints: [
          k(`${bp}.s1.h1`, b.hint1),
          k(`${bp}.s1.h2`, b.hint2),
          k(`${bp}.s1.h3`, b.hint3),
        ],
      },
      estimatedMinutes: b.estimatedMinutes,
      tags: b.tags,
    });
  });

  const dynTitleId = k("dyn.title", dynamic.title);
  const dynBriefId = k("dyn.brief", dynamic.brief);
  const dynNoteId = k("dyn.note", dynamic.note);
  const dynHeadId = k("dyn.s1.h", dynamic.title);
  const dynWhyId = k("dyn.s1.w", dynamic.usecase);
  const dynWorkId = k("dyn.s1.wk", "Evaluasi ulang dataset termutasi {{seedTag}} secara dinamis.");
  const dynTokId = k("dyn.s1.t", `Gunakan \`${dynamic.construct}\` agar lulus di semua seed.`);
  const dynEx1Id = k("dyn.s1.e1", `Baca data termutasi dari \`${dynamic.targetDatasetVar}\`.`);
  const dynEx2Id = k("dyn.s1.e2", `Susun hasil sesuai parameter skenario {{seedTag}}.`);
  const dynPitId = k("dyn.s1.p", dynamic.pitfall);
  const dynUcId = k("dyn.s1.u", dynamic.usecase);
  const dynH1 = k("dyn.s1.h1", dynamic.hint1);
  const dynH2 = k("dyn.s1.h2", dynamic.hint2);
  const dynH3 = k("dyn.s1.h3", dynamic.hint3);

  const dynamicGenerator: DynamicMissionGenerator = (base, baseDataset, seed) => {
    const v = dynamic.buildVariant(seed, baseDataset);
    const seedTag = formatSeedTag(seed);
    const branchId = `${base.id}__dyn_${seedTag}`;
    return {
      branchId,
      parentMissionId: base.id,
      branchIndex: 5,
      difficultyLabel: "Dinamis",
      complexityNoteId: dynNoteId,
      isDynamic: true,
      seed,
      datasetOverride: v.datasetOverride,
      mission: {
        ...base,
        id: branchId,
        slug: branchId,
        moduleCode: `${base.moduleCode}.D`,
        titleId: dynTitleId,
        briefId: dynBriefId,
        starterCode: v.starterCode,
        copyParams: { ...v.params, seedTag },
        gradingSpec: {
          ...base.gradingSpec,
          referenceCode: v.refCode,
        },
        steps: [
          {
            id: `${branchId}-s1`,
            stepNumber: 1,
            kind: "type_code",
            targetConstruct: dynamic.construct,
            targetDatasetVar: dynamic.targetDatasetVar,
            targetColumns: dynamic.targetColumns,
            expectedCode: v.refCode,
            actionHeadlineId: dynHeadId,
            whyOperationId: dynWhyId,
            logicDisplay: v.logicDisplay,
            workedExampleId: dynWorkId,
            tokenExplanations: [{ token: dynamic.construct, roleId: dynTokId }],
            executionStepsId: [dynEx1Id, dynEx2Id],
            pitfallWarningId: dynPitId,
            realWorldUseCaseId: dynUcId,
            staticHints: [dynH1, dynH2, dynH3],
          },
        ],
      },
    };
  };

  return {
    mission,
    branches: [b1, ...extraBranches],
    dynamicGenerator,
  };
}

/**
 * Deterministically appends a seeded metadata tag / row shift to non-pandas list[dict] datasets
 * so `dynamic(id, seed)` always produces distinct setupCode while preserving schema.
 */
export function buildMutatedListDataset(
  baseDataset: DatasetSpec,
  seed: string,
): DatasetSpec {
  if (baseDataset.id === "warung-kas") {
    return buildDynamicWarungDataset(baseDataset, seed);
  }
  const rng = mulberry32(hashSeed(`dyn-ds:${baseDataset.id}:${seed}`));
  const suffix = formatSeedTag(seed);
  const delta = 1 + Math.floor(rng() * 9);
  const marker = `_bt_seed_tag = ${JSON.stringify(suffix)}\n_bt_seed_delta = ${delta}`;
  return {
    ...baseDataset,
    setupCode: `${baseDataset.setupCode}\n${marker}`,
  };
}

/**
 * Deterministically appends a seeded marker to pandas datasets while preserving DataFrame schemas.
 */
export function buildMutatedPandasDataset(
  baseDataset: DatasetSpec,
  seed: string,
): DatasetSpec {
  const rng = mulberry32(hashSeed(`dyn-pd:${baseDataset.id}:${seed}`));
  const suffix = formatSeedTag(seed);
  const shift = 1 + Math.floor(rng() * 5);
  return {
    ...baseDataset,
    setupCode: `${baseDataset.setupCode}\n_bt_pd_seed = ${JSON.stringify(suffix)}\n_bt_pd_shift = ${shift}`,
  };
}
