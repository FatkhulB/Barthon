import { describe, expect, it } from "vitest";
import { createCatalog, type MissionCatalog } from "@/lib/catalog";
import type { CatalogContent, MissionSpec } from "@/lib/catalog/types";
import { emptySyncBundle } from "@/lib/entities";
import {
  computeStreaksFromActivity,
  createEmptyLocalState,
  deriveProgressSummary,
  recordProgressEvent,
  toLocalDateKey,
} from "../progress";

function makeMission(id: string, isBoss = false, tier: 0 | 1 | 2 = 0): MissionSpec {
  return {
    id,
    tier,
    moduleCode: isBoss ? `${tier}.9` : `${tier}.1`,
    slug: id,
    titleId: `t.${id}`,
    subtitleId: `t.${id}`,
    briefId: `b.${id}`,
    datasetId: "warung-kas",
    isBoss,
    estimatedMinutes: 5,
    tags: ["python"],
    starterCode: "x = 1",
    gradingSpec: {
      referenceCode: "x = 1",
      checkTarget: { kind: "variable", name: "x" },
      expectedOrderMatters: false,
      requiredConstructs: [],
      forbiddenConstructs: [],
      hiddenSeeds: [],
      targetAttempts: 3,
    },
    steps: [],
    deepLesson: {
      conceptOverviewId: "c",
      mathSection: {
        titleId: "mt",
        equationDisplay: "R",
        variables: [],
        workedExampleId: "mw",
      },
      pythonMapping: {
        patternCode: "x = 1",
        syntaxBreakdown: [],
        stepByStepExecutionId: [],
      },
      whyUseThis: {
        reasonId: "wr",
        comparison: {
          badWayLabelId: "bl",
          badWayExample: "x = 0",
          goodWayLabelId: "gl",
          goodWayExample: "x = 1",
          verdictId: "v",
        },
        realWorldUseCasesId: [],
        commonPitfallId: "cp",
      },
    },
    conceptKeys: [`concept:${id}`],
    skillWeights: {
      corePython: 1,
      dataCleaning: 0,
      pandasAnalytics: 0,
      architecturePerformance: 0,
      speedShortcuts: 0,
      automationEtl: 0,
    },
  };
}

function makeTestCatalog(): MissionCatalog {
  const m1 = makeMission("m-reg", false, 0);
  const m2 = makeMission("m-boss", true, 1);
  const content: CatalogContent = {
    tiers: [],
    datasets: [],
    missions: [m1, m2],
    branches: [],
    dynamicGenerators: {},
    copy: { "t.m-reg": "Misi 1", "b.m-reg": "Brief 1", "t.m-boss": "Boss 1", "b.m-boss": "Brief 2" },
    clinic: [],
    dojo: [],
    placement: [],
    drill: [],
    careerLabs: [],
  };
  return createCatalog(content);
}

describe("Progress reducer & derivations", () => {
  it("computes XP strictly (10/star x2 Boss, drill 15, clinic 5/bug, dojo 1/combo, labs 25) with max-star & idempotent replay", () => {
    const catalog = makeTestCatalog();
    const t1 = new Date(2026, 11, 10, 10, 0, 0);
    const t2 = new Date(2026, 11, 11, 10, 0, 0);

    let state = createEmptyLocalState();

    state = recordProgressEvent(
      state,
      {
        type: "mission_completed",
        localAttemptId: "att-1",
        missionId: "m-reg",
        submittedCode: "x = 1",
        stars: 2,
        efficiencyScore: 80,
        durationMs: 1200,
        hintsUsed: 0,
        diagnosticCodes: [],
      },
      catalog,
      t1,
    );

    // Replay same localAttemptId -> completely idempotent
    const replayed = recordProgressEvent(
      state,
      {
        type: "mission_completed",
        localAttemptId: "att-1",
        missionId: "m-reg",
        submittedCode: "x = 1",
        stars: 3,
        efficiencyScore: 100,
        durationMs: 900,
        hintsUsed: 0,
        diagnosticCodes: [],
      },
      catalog,
      t1,
    );
    expect(replayed).toBe(state);
    expect(deriveProgressSummary(state, catalog, t1).xpTotal).toBe(20); // 2 * 10

    // Higher attempt (att-2) improves to 3 stars (max-star keeps 3)
    state = recordProgressEvent(
      state,
      {
        type: "mission_completed",
        localAttemptId: "att-2",
        missionId: "m-reg",
        submittedCode: "x = 1",
        stars: 3,
        efficiencyScore: 95,
        durationMs: 800,
        hintsUsed: 0,
        diagnosticCodes: [],
      },
      catalog,
      t1,
    );
    // Lower later attempt (att-3, 1 star) must NOT downgrade bestStars
    state = recordProgressEvent(
      state,
      {
        type: "mission_completed",
        localAttemptId: "att-3",
        missionId: "m-reg",
        submittedCode: "x = 1",
        stars: 1,
        efficiencyScore: 50,
        durationMs: 1500,
        hintsUsed: 2,
        diagnosticCodes: [],
      },
      catalog,
      t1,
    );
    expect(state.progress["m-reg"].bestStars).toBe(3);

    // Boss mission 3 stars -> 3 * 10 * 2 = 60
    state = recordProgressEvent(
      state,
      {
        type: "mission_completed",
        localAttemptId: "att-4",
        missionId: "m-boss",
        submittedCode: "x = 1",
        stars: 3,
        efficiencyScore: 98,
        durationMs: 2100,
        hintsUsed: 0,
        diagnosticCodes: [],
      },
      catalog,
      t2,
    );

    // Drill +15, Clinic +5/bug (unique), Dojo +1/combo, Lab +25
    state = recordProgressEvent(
      state,
      { type: "drill_reviewed", conceptKey: "concept:m-reg", quality: "fast_correct" },
      catalog,
      t2,
    );
    state = recordProgressEvent(
      state,
      { type: "clinic_bug_fixed", bugSlug: "bug-not-in-null" },
      catalog,
      t2,
    );
    // Re-fixing same clinic bug does not double count
    state = recordProgressEvent(
      state,
      { type: "clinic_bug_fixed", bugSlug: "bug-not-in-null" },
      catalog,
      t2,
    );
    state = recordProgressEvent(
      state,
      {
        type: "dojo_combo",
        arenaSlug: "snippet-dasar",
        score: 120,
        bestCombo: 9,
        timeMs: 12_000,
        accuracyPct: 95,
      },
      catalog,
      t2,
    );
    state = recordProgressEvent(
      state,
      { type: "lab_completed", labId: "lab-an-1" },
      catalog,
      t2,
    );

    const summary = deriveProgressSummary(state, catalog, t2);
    // 30 (reg) + 60 (boss) + 15 (drill) + 5 (clinic) + 9 (dojo combo) + 25 (lab) = 144
    expect(summary.xpTotal).toBe(144);
    expect(summary.stars["m-reg"]).toBe(3);
    expect(summary.stars["m-boss"]).toBe(3);
    expect(summary.streakCurrent).toBe(2);
    expect(summary.longestStreak).toBe(2);
  });

  it("tracks streak using local calendar dates rather than UTC midnight shifts", () => {
    const day1 = new Date(2026, 11, 14, 0, 5, 0); // local 00:05
    const day2 = new Date(2026, 11, 15, 0, 10, 0);
    expect(toLocalDateKey(day1)).toBe("2026-12-14");
    expect(toLocalDateKey(day2)).toBe("2026-12-15");

    const streaks = computeStreaksFromActivity(
      {
        "2026-12-14": { dateKey: "2026-12-14", xpEarned: 20, sessionsCount: 1 },
        "2026-12-15": { dateKey: "2026-12-15", xpEarned: 15, sessionsCount: 1 },
      },
      day2,
    );
    expect(streaks.currentStreak).toBe(2);
    expect(streaks.longestStreak).toBe(2);
    expect(emptySyncBundle().preferences.styleMode).toBe("concise");
  });
});
