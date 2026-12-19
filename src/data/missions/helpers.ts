import type {
  MissionBranchSpec,
  MissionSpec,
  MissionStepSpec,
} from "@/data/types";

export interface SimpleBranchInput {
  base: MissionSpec;
  branchIndex: 2 | 3 | 4;
  difficultyLabel: "Variasi" | "Kompleks" | "Mastery";
  complexityNoteId: string;
  titleId: string;
  subtitleId: string;
  briefId: string;
  datasetId?: string;
  starterCode: string;
  gradingSpec: MissionSpec["gradingSpec"];
  step: Omit<MissionStepSpec, "id" | "stepNumber"> & {
    targetDatasetVar: string;
    targetColumns: string[];
    logicDisplay: string;
  };
  estimatedMinutes?: number;
  tags?: string[];
}

export function makeDasarBranch(
  base: MissionSpec,
  complexityNoteId: string,
): MissionBranchSpec {
  return {
    branchId: `${base.id}__b1`,
    parentMissionId: base.id,
    branchIndex: 1,
    difficultyLabel: "Dasar",
    complexityNoteId,
    mission: base,
  };
}

export function makeStaticBranch(input: SimpleBranchInput): MissionBranchSpec {
  const { base, branchIndex } = input;
  const branchId = `${base.id}__b${branchIndex}`;

  const stepSpec: MissionStepSpec = {
    id: `${branchId}-s1`,
    stepNumber: 1,
    kind: input.step.kind,
    targetConstruct: input.step.targetConstruct,
    targetDatasetVar: input.step.targetDatasetVar,
    targetColumns: input.step.targetColumns,
    expectedCode: input.step.expectedCode,
    actionHeadlineId: input.step.actionHeadlineId,
    whyOperationId: input.step.whyOperationId,
    logicDisplay: input.step.logicDisplay,
    workedExampleId: input.step.workedExampleId,
    tokenExplanations: input.step.tokenExplanations,
    executionStepsId: input.step.executionStepsId,
    pitfallWarningId: input.step.pitfallWarningId,
    realWorldUseCaseId: input.step.realWorldUseCaseId,
    staticHints: input.step.staticHints,
  };

  return {
    branchId,
    parentMissionId: base.id,
    branchIndex,
    difficultyLabel: input.difficultyLabel,
    complexityNoteId: input.complexityNoteId,
    mission: {
      ...base,
      id: branchId,
      slug: branchId,
      moduleCode: `${base.moduleCode}.${branchIndex}`,
      titleId: input.titleId,
      subtitleId: input.subtitleId,
      briefId: input.briefId,
      datasetId: input.datasetId ?? base.datasetId,
      starterCode: input.starterCode,
      gradingSpec: input.gradingSpec,
      steps: [stepSpec],
      estimatedMinutes: input.estimatedMinutes ?? base.estimatedMinutes,
      tags: input.tags ?? base.tags,
    },
  };
}
