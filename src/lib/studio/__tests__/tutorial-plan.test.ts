import { describe, expect, it } from "vitest";
import type { MissionStepSpec } from "@/lib/catalog";
import type { GradeReport } from "@/lib/python";
import {
  buildTutorialPlan,
  computeShadowOverlay,
  maskForChallenge,
} from "../tutorial-plan";

const SAMPLE_STEPS: MissionStepSpec[] = [
  {
    id: "s1",
    stepNumber: 1,
    kind: "type_code",
    targetConstruct: "call:sum",
    expectedCode: "sum(items)",
    actionHeadlineId: "h.1",
    whyOperationId: "w.1",
    workedExampleId: "e.1",
    tokenExplanations: [],
    executionStepsId: [],
    pitfallWarningId: "p.1",
    realWorldUseCaseId: "r.1",
    staticHints: ["h1", "h2", "h3"],
  },
  {
    id: "s2",
    stepNumber: 2,
    kind: "run_code",
    targetConstruct: "variable",
    expectedCode: "total = sum(items)",
    actionHeadlineId: "h.2",
    whyOperationId: "w.2",
    workedExampleId: "e.2",
    tokenExplanations: [],
    executionStepsId: [],
    pitfallWarningId: "p.2",
    realWorldUseCaseId: "r.2",
    staticHints: ["h1", "h2", "h3"],
  },
];

const PASS_REPORT: GradeReport = {
  stars: 3,
  dims: {
    D1: { passed: true, diagnostics: [] },
    D2: { passed: true, diagnostics: [] },
    D3: { passed: true, diagnostics: [] },
    D4: { passed: true, diagnostics: [] },
    D5: { passed: true, diagnostics: [] },
  },
  diagnostics: [],
  efficiencyScore: 100,
};

describe("tutorial-plan helpers", () => {
  it("computes prefix-matched shadow overlay against target code", () => {
    const partial = computeShadowOverlay("tot", "total = sum(items)");
    expect(partial.matchedPrefix).toBe("tot");
    expect(partial.remainingGhost).toBe("al = sum(items)");
    expect(partial.mismatchIndex).toBeNull();
    expect(partial.complete).toBe(false);

    const mismatched = computeShadowOverlay("tox", "total = sum(items)");
    expect(mismatched.mismatchIndex).toBe(2);
    expect(mismatched.remainingGhost).toBe("tal = sum(items)");

    const complete = computeShadowOverlay("total = sum(items)", "total = sum(items)");
    expect(complete.complete).toBe(true);
    expect(complete.remainingGhost).toBe("");
  });

  it("masks identifiers and literals for challenge mode without mutating structure", () => {
    const masked = maskForChallenge("total = sum(items)\n# hitung total");
    expect(masked).toContain("total");
    expect(masked).not.toContain("sum(items)");
    expect(masked).toContain("❬");
  });

  it("builds deterministic tutorial plan steps using real MissionStepSpec fields", () => {
    const initial = buildTutorialPlan({
      steps: SAMPLE_STEPS,
      referenceCode: "total = sum(items)",
      currentCode: "total = ",
    });
    expect(initial.totalSteps).toBe(2);
    expect(initial.activeStepIndex).toBe(0);
    expect(initial.steps[0].completed).toBe(false);

    const typed = buildTutorialPlan({
      steps: SAMPLE_STEPS,
      referenceCode: "total = sum(items)",
      currentCode: "total = sum(items)",
    });
    expect(typed.steps[0].completed).toBe(true);
    expect(typed.steps[1].completed).toBe(false);
    expect(typed.activeStepIndex).toBe(1);

    const graded = buildTutorialPlan({
      steps: SAMPLE_STEPS,
      referenceCode: "total = sum(items)",
      currentCode: "total = sum(items)",
      lastReport: PASS_REPORT,
    });
    expect(graded.allComplete).toBe(true);
    expect(graded.completedCount).toBe(2);
  });
});
