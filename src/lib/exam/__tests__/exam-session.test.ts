import { describe, expect, it } from "vitest";
import {
  buildExamPlan,
  computeReadinessReport,
} from "../exam-session";

describe("exam-session planner", () => {
  it("selects deterministic mission ids per seed and locks Sensei hints", () => {
    const pool = ["m01", "m02", "m03", "m04", "m05", "m06", "m07", "m08"];
    const run1 = buildExamPlan({ poolIds: pool, seed: "exam-2026-a", count: 4 });
    const run2 = buildExamPlan({ poolIds: pool, seed: "exam-2026-a", count: 4 });
    const run3 = buildExamPlan({ poolIds: pool, seed: "exam-2026-b", count: 4 });

    expect(run1.missionIds).toEqual(run2.missionIds);
    expect(run1.missionIds.length).toBe(4);
    expect(run1.senseiLocked).toBe(true);
    expect(run1.missionIds).not.toEqual(run3.missionIds);
  });

  it("computes readiness band from exam results", () => {
    const pro = computeReadinessReport([
      { missionId: "m1", stars: 3 },
      { missionId: "m2", stars: 3 },
      { missionId: "m3", stars: 2 },
    ]);
    expect(pro.band).toBe("ready");
    expect(pro.scorePct).toBeGreaterThanOrEqual(80);

    const low = computeReadinessReport([
      { missionId: "m1", stars: 1 },
      { missionId: "m2", stars: 0 },
    ]);
    expect(low.band).toBe("needs_review");
  });
});
