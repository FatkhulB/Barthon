import type { MissionStepSpec } from "@/lib/catalog";
import { scanPython, type GradeReport } from "@/lib/python";

export interface ShadowOverlayState {
  matchedPrefix: string;
  remainingGhost: string;
  mismatchIndex: number | null;
  complete: boolean;
}

export function computeShadowOverlay(
  currentCode: string,
  targetCode: string,
): ShadowOverlayState {
  let matchLen = 0;
  const maxLen = Math.min(currentCode.length, targetCode.length);
  while (matchLen < maxLen && currentCode[matchLen] === targetCode[matchLen]) {
    matchLen += 1;
  }

  const complete =
    currentCode === targetCode ||
    (currentCode.trimEnd() === targetCode.trimEnd() && currentCode.length >= targetCode.length);
  const mismatchIndex =
    matchLen < currentCode.length && !complete ? matchLen : null;

  return {
    matchedPrefix: targetCode.slice(0, matchLen),
    remainingGhost: targetCode.slice(matchLen),
    mismatchIndex,
    complete,
  };
}

export function maskForChallenge(referenceCode: string): string {
  const tokens = scanPython(referenceCode);
  let assignedLhs = false;
  let atLineStart = true;

  return tokens
    .map((tok) => {
      if (tok.text.includes("\n")) {
        atLineStart = true;
        assignedLhs = false;
        return tok.text;
      }
      if (tok.kind === "comment" || tok.kind === "whitespace") return tok.text;
      if (tok.text === "=") {
        assignedLhs = true;
        atLineStart = false;
        return tok.text;
      }
      if (atLineStart && tok.kind === "ident" && !assignedLhs) {
        atLineStart = false;
        return tok.text;
      }
      atLineStart = false;
      if (tok.kind === "keyword" || tok.kind === "punct" || tok.kind === "operator") {
        return tok.text;
      }
      if (
        tok.kind === "builtin" ||
        tok.kind === "ident" ||
        tok.kind === "string" ||
        tok.kind === "fstring" ||
        tok.kind === "number"
      ) {
        return "❬...❭";
      }
      return tok.text;
    })
    .join("");
}

export interface TutorialStepState {
  spec: MissionStepSpec;
  completed: boolean;
}

export interface TutorialPlanState {
  steps: TutorialStepState[];
  totalSteps: number;
  completedCount: number;
  activeStepIndex: number;
  allComplete: boolean;
}

function normalizeSnippet(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function stepMatchesCode(
  step: MissionStepSpec,
  currentCode: string,
  lastReport?: GradeReport,
): boolean {
  if (step.kind === "run_code" || step.kind === "explain_output") {
    return (lastReport?.stars ?? 0) >= 2;
  }
  const normalizedCode = normalizeSnippet(currentCode);
  if (!normalizedCode) return false;
  const normalizedExpected = normalizeSnippet(step.expectedCode);
  if (normalizedExpected && normalizedCode.includes(normalizedExpected)) {
    return true;
  }
  const construct = step.targetConstruct.trim();
  if (construct.startsWith("call:")) {
    const fn = construct.slice(5);
    return new RegExp(`\\b${fn}\\s*\\(`).test(currentCode);
  }
  if (construct.startsWith("import:")) {
    const mod = construct.slice(7);
    return currentCode.includes(mod);
  }
  if (construct && normalizedCode.includes(construct)) {
    return true;
  }
  return false;
}

export function buildTutorialPlan(input: {
  steps: MissionStepSpec[];
  referenceCode: string;
  currentCode: string;
  lastReport?: GradeReport;
}): TutorialPlanState {
  const ordered = [...input.steps].sort((a, b) => a.stepNumber - b.stepNumber);
  const steps: TutorialStepState[] = ordered.map((spec) => ({
    spec,
    completed: stepMatchesCode(spec, input.currentCode, input.lastReport),
  }));

  const completedCount = steps.filter((s) => s.completed).length;
  const firstPending = steps.findIndex((s) => !s.completed);
  const activeStepIndex =
    firstPending === -1 ? Math.max(0, steps.length - 1) : firstPending;

  return {
    steps,
    totalSteps: steps.length,
    completedCount,
    activeStepIndex,
    allComplete: steps.length > 0 && firstPending === -1,
  };
}
