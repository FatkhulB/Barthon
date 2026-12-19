import type { RadarAxis } from "@/lib/progress";
import type {
  AnalyticsConfig,
  DatasetSpec,
  EtlStep,
  GradingSpec,
  SensitivityGridConfig,
  StyleAnnotationHints,
} from "@/lib/python";

export type TierId = 0 | 1 | 2 | 3 | 4 | 5;

export interface TierMeta {
  tier: TierId;
  slug: string;
  titleId: string;
  taglineId: string;
  focusSkills: string[];
  accentVar: string;
}

export type BranchDifficulty =
  | "Dasar"
  | "Variasi"
  | "Kompleks"
  | "Mastery"
  | "Dinamis";

export type MissionStepKind =
  | "type_code"
  | "run_code"
  | "edit_block"
  | "explain_output";

export interface PythonTokenExplanation {
  token: string;
  roleId: string;
  example?: string;
}

export interface MissionStepSpec {
  id: string;
  stepNumber: number;
  kind: MissionStepKind;
  targetConstruct: string;
  targetDatasetVar?: string;
  targetColumns?: string[];
  expectedCode: string;
  actionHeadlineId: string;
  whyOperationId: string;
  logicDisplay?: string;
  workedExampleId: string;
  tokenExplanations: PythonTokenExplanation[];
  executionStepsId: string[];
  pitfallWarningId: string;
  realWorldUseCaseId: string;
  staticHints: [string, string, string];
}

export interface DeepLessonVariable {
  symbol: string;
  meaningId: string;
  pythonRef: string;
}

export interface DeepLessonSpec {
  conceptOverviewId: string;
  mathSection: {
    titleId: string;
    equationDisplay: string;
    variables: DeepLessonVariable[];
    workedExampleId: string;
  };
  pythonMapping: {
    patternCode: string;
    syntaxBreakdown: Array<{
      syntax: string;
      roleId: string;
      example: string;
    }>;
    stepByStepExecutionId: string[];
  };
  whyUseThis: {
    reasonId: string;
    comparison: {
      badWayLabelId: string;
      badWayExample: string;
      goodWayLabelId: string;
      goodWayExample: string;
      verdictId: string;
    };
    realWorldUseCasesId: string[];
    commonPitfallId: string;
  };
}

export interface MissionSpec {
  id: string;
  tier: TierId;
  moduleCode: string;
  slug: string;
  isBoss: boolean;
  titleId: string;
  subtitleId: string;
  briefId: string;
  datasetId: string;
  starterCode: string;
  styleHints?: StyleAnnotationHints;
  gradingSpec: GradingSpec;
  steps: MissionStepSpec[];
  deepLesson: DeepLessonSpec;
  skillWeights: Record<RadarAxis, number>;
  conceptKeys: string[];
  estimatedMinutes: number;
  tags: string[];
  copyParams?: Record<string, string | number>;
}

export interface MissionBranchSpec {
  branchId: string;
  parentMissionId: string;
  branchIndex: number;
  difficultyLabel: BranchDifficulty;
  complexityNoteId: string;
  isDynamic?: boolean;
  seed?: string;
  datasetOverride?: DatasetSpec;
  mission: MissionSpec;
}

export type DynamicMissionGenerator = (
  baseMission: MissionSpec,
  baseDataset: DatasetSpec,
  seed: string,
) => MissionBranchSpec;

export interface ClinicCase {
  id: string;
  slug: string;
  tier: TierId;
  category: string;
  titleId: string;
  symptomId: string;
  datasetId: string;
  brokenCode: string;
  fixedCode: string;
  gradingSpec: GradingSpec;
  rootCauseQuestion: {
    promptId: string;
    optionsIds: string[];
    correctIndex: number;
    explanationId: string;
  };
  conceptKeys: string[];
}

export type DojoPromptKind = "snippet" | "shortcut";

export interface DojoPrompt {
  id: string;
  kind: DojoPromptKind;
  instructionId: string;
  contextHintId: string;
  category:
    | "basics"
    | "collections"
    | "comprehensions"
    | "pandas"
    | "functions"
    | "navigation"
    | "formatting";
  targetTimeMs: number;
  expectedCode?: string;
  winCombo?: string[];
  macCombo?: string[];
  displayWin?: string;
  displayMac?: string;
}

export interface DojoArena {
  slug: string;
  titleId: string;
  subtitleId: string;
  difficulty: "Pemula" | "Menengah" | "Pro";
  timeLimitSec: number;
  prompts: DojoPrompt[];
}

export type DrillCardKind =
  | "quick_code"
  | "spot_bug"
  | "predict_output"
  | "shortcut";

export interface DrillCard {
  id: string;
  tier: TierId;
  kind: DrillCardKind;
  conceptKey: string;
  promptId: string;
  codeSnippet?: string;
  datasetId?: string;
  optionsIds?: string[];
  correctIndex?: number;
  expectedCode?: string;
  answerRevealId: string;
  explanationId: string;
}

export interface PlacementQuestion {
  id: string;
  tier: TierId;
  difficultyRank: number;
  promptId: string;
  datasetId: string;
  starterCode: string;
  gradingSpec: GradingSpec;
  conceptKeys: string[];
}

export type LabKind = "analytics" | "etl" | "engine";

export interface LabSpec {
  id: string;
  slug: string;
  kind: LabKind;
  titleId: string;
  subtitleId: string;
  briefId: string;
  datasetId: string;
  month2SetupCode?: string;
  starterCode?: string;
  expectedCode?: string;
  gradingSpec?: GradingSpec;
  analyticsConfig?: AnalyticsConfig;
  etlSource?: string;
  etlSteps?: EtlStep[];
  engineSubtype?: "heap" | "debugger" | "bigo";
  heapCode?: string;
  debugCode?: string;
  benchmarkConfig?: {
    setup: string;
    slowCode: string;
    fastCode: string;
    sizes: number[];
  };
  sensitivityConfig?: SensitivityGridConfig;
  xpReward: number;
}

export interface CapstoneTaskSpec {
  id: string;
  titleId: string;
  briefId: string;
  starterCode: string;
  gradingSpec: GradingSpec;
}

export interface CapstoneSpec {
  id: string;
  slug: string;
  titleId: string;
  subtitleId: string;
  briefId: string;
  datasetId: string;
  tasks: CapstoneTaskSpec[];
}

export interface CareerLabChallenge {
  id: string;
  titleId: string;
  briefId: string;
  datasetId: string;
  starterCode: string;
  gradingSpec: GradingSpec;
}

export interface CareerLabSpec {
  slug: string;
  titleId: string;
  subtitleId: string;
  targetRole: string;
  labHref: string;
  missionSlugs: string[];
  challenges: CareerLabChallenge[];
}

export type PlaybookCategory =
  | "Core & Operators"
  | "Collections & Unpacking"
  | "Strings & Regex"
  | "Date, Time & Math"
  | "Comprehensions & Iteration"
  | "Functions & Decorators"
  | "DataFrame Selection & Cleaning"
  | "GroupBy, Merge & Window"
  | "Performance, Memory & Safety";

export interface PlaybookEntry {
  slug: string;
  name: string;
  category: PlaybookCategory;
  tier: TierId;
  indoAlias?: string;
  syntax: string;
  summaryId: string;
  pitfallId: string;
  logicDisplay: string;
  logicExplanationId: string;
  whyUseThisId: string;
  alternativeVsId: string;
  datasetId: string;
  exampleCode: string;
  relatedSlugs: string[];
}

export interface CatalogContent {
  tiers: TierMeta[];
  datasets: DatasetSpec[];
  missions: MissionSpec[];
  branches: MissionBranchSpec[];
  dynamicGenerators?: Record<string, DynamicMissionGenerator>;
  copy: Record<string, string>;
  clinic?: ClinicCase[];
  dojo?: DojoArena[];
  placement?: PlacementQuestion[];
  drill?: DrillCard[];
  careerLabs?: CareerLabSpec[];
  labs?: LabSpec[];
  capstones?: CapstoneSpec[];
  playbook?: PlaybookEntry[];
}

export interface MissionCatalog {
  listTiers(): TierMeta[];
  listMissions(tier?: TierId): MissionSpec[];
  get(idOrSlug: string): MissionSpec | undefined;
  variants(id: string): MissionBranchSpec[];
  dynamic(id: string, seed: string): MissionBranchSpec;
  deepLesson(id: string): DeepLessonSpec;
  dataset(id: string): DatasetSpec;
  copy(
    id: string,
    params?: Record<string, string | number | boolean>,
  ): string;
  hasCopy(id: string): boolean;
  clinicCases(): ClinicCase[];
  clinicCase(slug: string): ClinicCase | undefined;
  dojoArenas(): DojoArena[];
  placementQuestions(): PlacementQuestion[];
  drillCards(): DrillCard[];
  careerLabs(): CareerLabSpec[];
  labs(kind?: LabKind): LabSpec[];
  capstones(): CapstoneSpec[];
  capstone(slug: string): CapstoneSpec | undefined;
  playbook(): PlaybookEntry[];
  playbookEntry(slug: string): PlaybookEntry | undefined;
}
