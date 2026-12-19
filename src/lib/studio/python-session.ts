import {
  applyPythonStyle,
  buildExecutionXRay,
  captureHeapGraph,
  cycleF4,
  extractLineageGraph,
  gradeSubmission,
  previewStructureState,
  socraticHint,
  type DatasetSpec,
  type GradeReport,
  type GradingSpec,
  type HeapGraphSnapshot,
  type HintStage,
  type LineageGraph,
  type PythonEngine,
  type RunResult,
  type SocraticHintOutput,
  type StructurePreviewState,
  type StyleAnnotationHints,
  type StyleMode,
  type XRayResult,
} from "@/lib/python";
import {
  buildPythonAutocomplete,
  extractPrefixAtCursor,
  handlePythonEnterIndent,
  handlePythonTabIndent,
  togglePythonCommentAtCursor,
  type AutocompleteItem,
} from "./editor-helpers";

export {
  buildPythonAutocomplete,
  extractPrefixAtCursor,
  handlePythonEnterIndent,
  handlePythonTabIndent,
  togglePythonCommentAtCursor,
  type AutocompleteItem,
};

export const MAX_UNDO_STEPS = 100;

export interface EditorSnapshot {
  code: string;
  cursor: number;
}

export interface PythonSessionState {
  initialCode: string;
  code: string;
  cursor: number;
  dataset: DatasetSpec;
  spec?: GradingSpec;
  styleMode: StyleMode;
  styleHints?: StyleAnnotationHints;
  undoStack: EditorSnapshot[];
  redoStack: EditorSnapshot[];
  status: "idle" | "running" | "grading" | "tracing";
  lastResult?: RunResult;
  lastReport?: GradeReport;
  xray?: XRayResult;
  xrayOpen: boolean;
  xrayStep: number;
  heap?: HeapGraphSnapshot;
  lineage?: LineageGraph;
  previewState: StructurePreviewState | null;
  hintStage: 0 | HintStage;
  lastHint?: SocraticHintOutput;
  attempts: number;
  startedAtMs: number;
}

export type PythonSessionAction =
  | { type: "EDIT"; code: string; cursor: number }
  | { type: "CURSOR"; cursor: number }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "SET_STATUS"; status: PythonSessionState["status"] }
  | { type: "SET_STYLE_MODE"; styleMode: StyleMode }
  | { type: "APPLY_STYLE" }
  | { type: "CYCLE_F4" }
  | { type: "RUN_COMPLETE"; result: RunResult; lineage?: LineageGraph }
  | { type: "XRAY_COMPLETE"; xray: XRayResult; heap?: HeapGraphSnapshot }
  | { type: "SET_XRAY_OPEN"; open: boolean }
  | { type: "SET_XRAY_STEP"; step: number }
  | { type: "GRADE_COMPLETE"; report: GradeReport }
  | { type: "HINT_REQUESTED"; stage: HintStage; hint?: SocraticHintOutput }
  | { type: "RESET"; initialCode?: string; dataset?: DatasetSpec; spec?: GradingSpec };

function getLineSlice(code: string, cursor: number): string {
  const safe = Math.max(0, Math.min(cursor, code.length));
  const start = code.lastIndexOf("\n", safe - 1) + 1;
  const endIdx = code.indexOf("\n", safe);
  return code.slice(start, endIdx === -1 ? code.length : endIdx);
}

function detectPreviewAtCursor(
  code: string,
  cursor: number,
): StructurePreviewState | null {
  const line = getLineSlice(code, cursor);
  if (/how\s*=\s*["'](inner|left|right|outer)["']/.test(line)) {
    return previewStructureState("merge_how", line);
  }
  if (/(?:==|!=|\bis(?:\s+not)?)\s+None\b/.test(line)) {
    return previewStructureState("null_check", line);
  }
  if (/\b(?:reverse|ascending)\s*=\s*(?:True|False)\b/.test(line)) {
    return previewStructureState("sort_dir", line);
  }
  if (/\[[^\]]*:[^\]]*\]/.test(line)) {
    return previewStructureState("slice", line);
  }
  return null;
}

export function createPythonSession(init: {
  initialCode: string;
  dataset: DatasetSpec;
  spec?: GradingSpec;
  styleMode?: StyleMode;
  styleHints?: StyleAnnotationHints;
  cursor?: number;
  nowMs?: number;
}): PythonSessionState {
  const cursor = init.cursor ?? init.initialCode.length;
  return {
    initialCode: init.initialCode,
    code: init.initialCode,
    cursor,
    dataset: init.dataset,
    spec: init.spec,
    styleMode: init.styleMode ?? "concise",
    styleHints: init.styleHints,
    undoStack: [],
    redoStack: [],
    status: "idle",
    xrayOpen: false,
    xrayStep: 0,
    previewState: detectPreviewAtCursor(init.initialCode, cursor),
    hintStage: 0,
    attempts: 0,
    startedAtMs: init.nowMs ?? Date.now(),
  };
}

function pushUndo(stack: EditorSnapshot[], snapshot: EditorSnapshot): EditorSnapshot[] {
  const next = [...stack, snapshot];
  if (next.length > MAX_UNDO_STEPS) {
    return next.slice(next.length - MAX_UNDO_STEPS);
  }
  return next;
}

export function applyPythonEdit(
  state: PythonSessionState,
  code: string,
  cursor: number,
): PythonSessionState {
  if (code === state.code) {
    return pythonSessionReducer(state, { type: "CURSOR", cursor });
  }
  return pythonSessionReducer(state, { type: "EDIT", code, cursor });
}

export function pythonSessionReducer(
  state: PythonSessionState,
  action: PythonSessionAction,
): PythonSessionState {
  switch (action.type) {
    case "EDIT": {
      if (action.code === state.code && action.cursor === state.cursor) return state;
      return {
        ...state,
        code: action.code,
        cursor: action.cursor,
        undoStack: pushUndo(state.undoStack, { code: state.code, cursor: state.cursor }),
        redoStack: [],
        previewState: detectPreviewAtCursor(action.code, action.cursor),
      };
    }
    case "CURSOR": {
      if (action.cursor === state.cursor) return state;
      return {
        ...state,
        cursor: action.cursor,
        previewState: detectPreviewAtCursor(state.code, action.cursor),
      };
    }
    case "UNDO": {
      if (state.undoStack.length === 0) return state;
      const prev = state.undoStack[state.undoStack.length - 1];
      return {
        ...state,
        code: prev.code,
        cursor: prev.cursor,
        undoStack: state.undoStack.slice(0, -1),
        redoStack: pushUndo(state.redoStack, { code: state.code, cursor: state.cursor }),
        previewState: detectPreviewAtCursor(prev.code, prev.cursor),
      };
    }
    case "REDO": {
      if (state.redoStack.length === 0) return state;
      const next = state.redoStack[state.redoStack.length - 1];
      return {
        ...state,
        code: next.code,
        cursor: next.cursor,
        undoStack: pushUndo(state.undoStack, { code: state.code, cursor: state.cursor }),
        redoStack: state.redoStack.slice(0, -1),
        previewState: detectPreviewAtCursor(next.code, next.cursor),
      };
    }
    case "SET_STATUS":
      return { ...state, status: action.status };
    case "SET_STYLE_MODE":
      return { ...state, styleMode: action.styleMode };
    case "APPLY_STYLE": {
      const styled = applyPythonStyle(state.code, state.styleMode, state.styleHints);
      if (styled === state.code) return state;
      const nextCursor = Math.min(state.cursor, styled.length);
      return {
        ...state,
        code: styled,
        cursor: nextCursor,
        undoStack: pushUndo(state.undoStack, { code: state.code, cursor: state.cursor }),
        redoStack: [],
        previewState: detectPreviewAtCursor(styled, nextCursor),
      };
    }
    case "CYCLE_F4": {
      const cycled = cycleF4(state.code, state.cursor);
      if (!cycled) return state;
      return {
        ...state,
        code: cycled.code,
        cursor: cycled.cursor,
        undoStack: pushUndo(state.undoStack, { code: state.code, cursor: state.cursor }),
        redoStack: [],
        previewState: previewStructureState(
          cycled.changed,
          getLineSlice(cycled.code, cycled.cursor),
        ),
      };
    }
    case "RUN_COMPLETE":
      return {
        ...state,
        status: "idle",
        lastResult: action.result,
        lineage: action.lineage ?? state.lineage,
      };
    case "XRAY_COMPLETE":
      return {
        ...state,
        status: "idle",
        xray: action.xray,
        heap: action.heap ?? state.heap,
        xrayOpen: true,
        xrayStep: 0,
      };
    case "SET_XRAY_OPEN":
      return { ...state, xrayOpen: action.open };
    case "SET_XRAY_STEP": {
      const maxIdx =
        state.xray?.ok && state.xray.steps.length > 0 ? state.xray.steps.length - 1 : 0;
      const clamped = Math.max(0, Math.min(action.step, maxIdx));
      return { ...state, xrayStep: clamped };
    }
    case "GRADE_COMPLETE":
      return {
        ...state,
        status: "idle",
        lastReport: action.report,
        attempts: state.attempts + 1,
      };
    case "HINT_REQUESTED": {
      const nextStage = Math.max(state.hintStage, action.stage) as HintStage;
      return {
        ...state,
        hintStage: nextStage,
        lastHint: action.hint ?? state.lastHint,
      };
    }
    case "RESET": {
      const initialCode = action.initialCode ?? state.initialCode;
      const dataset = action.dataset ?? state.dataset;
      const spec = action.spec ?? state.spec;
      return {
        ...createPythonSession({
          initialCode,
          dataset,
          spec,
          styleMode: state.styleMode,
          styleHints: state.styleHints,
        }),
      };
    }
    default:
      return state;
  }
}

export function runSessionStyle(state: PythonSessionState): PythonSessionState {
  return pythonSessionReducer(state, { type: "APPLY_STYLE" });
}

export function requestSessionHint(
  state: PythonSessionState,
  stage: HintStage,
): PythonSessionState {
  const hint = state.spec
    ? socraticHint({
        spec: state.spec,
        code: state.code,
        report: state.lastReport,
        stage,
      })
    : undefined;
  return pythonSessionReducer(state, { type: "HINT_REQUESTED", stage, hint });
}

export async function runSessionCode(
  engine: PythonEngine,
  state: PythonSessionState,
): Promise<PythonSessionState> {
  await engine.reset(state.dataset);
  const result = await engine.run(state.code);
  const lineage = await extractLineageGraph(engine, state.code, state.dataset);
  return pythonSessionReducer(state, { type: "RUN_COMPLETE", result, lineage });
}

export async function runSessionXRay(
  engine: PythonEngine,
  state: PythonSessionState,
): Promise<PythonSessionState> {
  await engine.reset(state.dataset);
  const xray = await buildExecutionXRay(engine, state.code);
  let heap: HeapGraphSnapshot | undefined;
  if (engine.captureHeap) {
    try {
      heap = await captureHeapGraph(engine, state.code);
    } catch {
      heap = undefined;
    }
  }
  return pythonSessionReducer(state, { type: "XRAY_COMPLETE", xray, heap });
}

export async function runSessionGrade(
  engine: PythonEngine,
  state: PythonSessionState,
  seed: string,
  nowMs: number = Date.now(),
): Promise<PythonSessionState> {
  if (!state.spec) return state;
  const attempts = state.attempts + 1;
  const durationMs = Math.max(0, nowMs - state.startedAtMs);
  const report = await gradeSubmission(state.spec, state.code, {
    engine,
    dataset: state.dataset,
    seed,
    attempt: {
      hintStage: state.hintStage,
      durationMs,
      attempts,
    },
  });
  return pythonSessionReducer(state, { type: "GRADE_COMPLETE", report });
}
