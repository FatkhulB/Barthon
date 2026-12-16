export const DEFAULT_TIMEOUT_MS = 3000;
export const MAX_SCRIPT_LENGTH = 20_000;
export const MAX_DATAFRAME_FETCH_ROWS = 5000;
export const MAX_DATAFRAME_DISPLAY_ROWS = 1000;
export const MAX_TRACE_STEPS = 100_000;

export type PyTokenKind =
  | "keyword"
  | "builtin"
  | "ident"
  | "string"
  | "fstring"
  | "number"
  | "comment"
  | "operator"
  | "punct"
  | "decorator"
  | "whitespace"
  | "unknown";

export interface PyToken {
  kind: PyTokenKind;
  text: string;
  start: number;
  end: number;
}

export type StyleMode = "concise" | "typed";

export interface FunctionAnnotationHint {
  params?: Record<string, string>;
  returns?: string;
}

export type StyleAnnotationHints = Record<string, FunctionAnnotationHint>;

export interface DataFramePreview {
  columns: string[];
  dtypes: Record<string, string>;
  rows: Record<string, unknown>[];
  totalRows: number;
  truncated: boolean;
}

export interface VariableSummary {
  name: string;
  typeName: string;
  repr: string;
  id: string;
  size?: number;
}

export interface RunOk {
  ok: true;
  stdout: string;
  stderr: string;
  valueJson: string | null;
  valueType: string;
  dataframe?: DataFramePreview;
  locals: VariableSummary[];
  opCount: number;
  durationMs: number;
  truncated: boolean;
}

export type RunErrorCode = "TIMEOUT" | "BLOCKED" | "SYNTAX" | "RUNTIME";

export interface RunErrorDetail {
  code: RunErrorCode;
  type: string;
  message: string;
  lineno?: number;
  colOffset?: number;
}

export interface RunErr {
  ok: false;
  durationMs: number;
  error: RunErrorDetail;
}

export type RunResult = RunOk | RunErr;

export type SeedKind =
  | "extra_rows"
  | "none_nan"
  | "duplicate_keys"
  | "dirty_text"
  | "empty_input"
  | "extreme_outlier"
  | "shuffle_order"
  | "fanout";

export interface DatasetColumnMeta {
  name: string;
  dtype: string;
  nullable?: boolean;
}

export interface DatasetTableMeta {
  name: string;
  columns: DatasetColumnMeta[];
  rowCount?: number;
}

export interface DatasetVarMeta {
  name: string;
  type: string;
  descriptionId?: string;
}

export interface DatasetSpec {
  id: string;
  title: string;
  requiresPandas?: boolean;
  setupCode: string;
  tables: DatasetTableMeta[];
  variables: DatasetVarMeta[];
}

export interface SeedMutation {
  id: string;
  kind: SeedKind;
  setupCode: string;
}

export interface CodeShape {
  parseFailed: boolean;
  hasFunctionDef: boolean;
  functionNames: string[];
  hasClassDef: boolean;
  hasComprehension: boolean;
  hasGenerator: boolean;
  hasDecorator: boolean;
  hasTryExcept: boolean;
  hasBareExcept: boolean;
  hasMutableDefault: boolean;
  hasEqNone: boolean;
  hasNanEquality: boolean;
  hasRangeLen: boolean;
  shadowedBuiltins: string[];
  usesIterrows: boolean;
  usesPandas: boolean;
  usesNumpy: boolean;
  imports: string[];
  calls: string[];
  maxIfDepth: number;
  onlyConstants: boolean;
  constants: (string | number | boolean)[];
  lineCount: number;
}

export interface AnalyzeResult {
  allowed: boolean;
  reason?: string;
  shape: CodeShape;
}

export interface XRayStep {
  stepIndex: number;
  line: number;
  codeLine: string;
  event: "line" | "call" | "return" | "exception";
  scopeName: string;
  locals: VariableSummary[];
  changedKeys: string[];
  dataframePreview?: DataFramePreview;
  stdoutDelta: string;
  explanationKey: string;
}

export type XRayResult =
  | { ok: true; steps: XRayStep[]; truncated: boolean }
  | { ok: false; error: RunErrorDetail };

export interface BenchmarkPoint {
  size: number;
  slowMs: number;
  fastMs: number;
  speedup: number;
}

export type BenchmarkResult =
  | { ok: true; points: BenchmarkPoint[] }
  | { ok: false; error: RunErrorDetail };

export interface RunOptions {
  timeoutMs?: number;
  maxRows?: number;
  exprOnly?: boolean;
  countOps?: boolean;
}

export interface WorkerTransport {
  call<T>(
    payload: Record<string, unknown>,
    timeoutMs?: number,
  ): Promise<{ timedOut: false; value: T } | { timedOut: true }>;
  terminate(): Promise<void>;
  dispose(): Promise<void>;
}

export interface PythonEngine {
  run(code: string, opts?: RunOptions): Promise<RunResult>;
  reset(dataset: DatasetSpec, mutation?: SeedMutation): Promise<void>;
  analyze(code: string): Promise<AnalyzeResult>;
  traceXRay(code: string, opts?: { maxSteps?: number }): Promise<XRayResult>;
  benchmark(
    setup: string,
    slowCode: string,
    fastCode: string,
    sizes: number[],
  ): Promise<BenchmarkResult>;
  fork(mutation?: SeedMutation): Promise<PythonEngine>;
  dispose(): Promise<void>;
}
