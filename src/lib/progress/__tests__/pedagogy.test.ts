import { describe, expect, it } from "vitest";
import {
  computeLevelInfo,
  computeSkillRadar,
  isFsrsDue,
  levelForXp,
  retentionFactor,
  scheduleFsrsReview,
  TIER_WEIGHTS,
  titleForLevel,
  xpForLevel,
  type SkillRadarMissionInput,
} from "../index";

describe("FSRS-Lite Scheduler", () => {
  it("scales intervals by 2.5x on fast_correct, 1.5x on slow_correct, and resets to 1 day on wrong", () => {
    const now = new Date("2026-12-16T10:00:00.000Z");

    const fast1 = scheduleFsrsReview({
      intervalDays: 2,
      stability: 1,
      quality: "fast_correct",
    });
    expect(fast1.intervalDays).toBe(5);
    expect(fast1.stability).toBeCloseTo(1.3, 5);
    expect(fast1.nextReviewAt(now).toISOString()).toBe(
      "2026-12-21T10:00:00.000Z",
    );

    const slow1 = scheduleFsrsReview({
      intervalDays: 4,
      stability: 2,
      quality: "slow_correct",
    });
    expect(slow1.intervalDays).toBe(6);
    expect(slow1.stability).toBeCloseTo(2.2, 5);
    expect(slow1.nextReviewAt(now).toISOString()).toBe(
      "2026-12-22T10:00:00.000Z",
    );

    const wrong = scheduleFsrsReview({
      intervalDays: 10,
      stability: 3,
      quality: "wrong",
    });
    expect(wrong.intervalDays).toBe(1);
    expect(wrong.stability).toBeCloseTo(1.5, 5);
    expect(wrong.nextReviewAt(now).toISOString()).toBe(
      "2026-12-17T10:00:00.000Z",
    );

    expect(isFsrsDue(wrong.nextReviewAt(now), now)).toBe(false);
    expect(
      isFsrsDue(wrong.nextReviewAt(now), new Date("2026-12-17T10:00:00.000Z")),
    ).toBe(true);
  });
});

describe("6-Axis Skill Radar & XP Curve", () => {
  const sampleMissions: SkillRadarMissionInput[] = [
    {
      id: "m0",
      tier: 0,
      skillWeights: { corePython: 1 },
    },
    {
      id: "m2",
      tier: 2,
      skillWeights: { dataCleaning: 0.6, corePython: 0.4 },
    },
    {
      id: "m3",
      tier: 3,
      skillWeights: { pandasAnalytics: 0.7, corePython: 0.3 },
    },
    {
      id: "m5",
      tier: 5,
      skillWeights: { architecturePerformance: 0.6, automationEtl: 0.4 },
    },
  ];

  it("uses tier weights 0..5 = 0.4..1.4, increases monotonically with stars, and decays with retention", () => {
    expect(TIER_WEIGHTS).toEqual({
      0: 0.4,
      1: 0.6,
      2: 0.8,
      3: 1.0,
      4: 1.2,
      5: 1.4,
    });

    const now = new Date("2026-12-16T12:00:00.000Z");
    const freshIso = "2026-12-15T12:00:00.000Z";
    const staleIso = "2026-10-01T12:00:00.000Z";

    expect(retentionFactor(freshIso, now)).toBe(1.0);
    expect(retentionFactor(staleIso, now)).toBe(0.85);

    const radar1Star = computeSkillRadar({
      missions: sampleMissions,
      progressByMission: {
        m0: { bestStars: 1, lastAttemptAt: freshIso },
        m2: { bestStars: 1, lastAttemptAt: freshIso },
        m3: { bestStars: 1, lastAttemptAt: freshIso },
        m5: { bestStars: 1, lastAttemptAt: freshIso },
      },
      now,
    });

    const radar2Star = computeSkillRadar({
      missions: sampleMissions,
      progressByMission: {
        m0: { bestStars: 2, lastAttemptAt: freshIso },
        m2: { bestStars: 2, lastAttemptAt: freshIso },
        m3: { bestStars: 2, lastAttemptAt: freshIso },
        m5: { bestStars: 2, lastAttemptAt: freshIso },
      },
      now,
    });

    const radar3StarFresh = computeSkillRadar({
      missions: sampleMissions,
      progressByMission: {
        m0: { bestStars: 3, lastAttemptAt: freshIso },
        m2: { bestStars: 3, lastAttemptAt: freshIso },
        m3: { bestStars: 3, lastAttemptAt: freshIso },
        m5: { bestStars: 3, lastAttemptAt: freshIso },
      },
      now,
    });

    const radar3StarStale = computeSkillRadar({
      missions: sampleMissions,
      progressByMission: {
        m0: { bestStars: 3, lastAttemptAt: staleIso },
        m2: { bestStars: 3, lastAttemptAt: staleIso },
        m3: { bestStars: 3, lastAttemptAt: staleIso },
        m5: { bestStars: 3, lastAttemptAt: staleIso },
      },
      now,
    });

    expect(radar1Star.corePython).toBeLessThan(radar2Star.corePython);
    expect(radar2Star.corePython).toBeLessThan(radar3StarFresh.corePython);
    expect(radar3StarFresh.corePython).toBe(100);
    expect(radar3StarFresh.dataCleaning).toBe(100);
    expect(radar3StarFresh.pandasAnalytics).toBe(100);
    expect(radar3StarFresh.architecturePerformance).toBe(100);
    expect(radar3StarFresh.automationEtl).toBe(100);

    expect(radar3StarStale.corePython).toBe(85);
    expect(radar3StarStale.dataCleaning).toBe(85);
    expect(radar3StarStale.pandasAnalytics).toBe(85);
    expect(radar3StarStale.architecturePerformance).toBe(85);
    expect(radar3StarStale.automationEtl).toBe(85);
    expect(radar3StarStale.speedShortcuts).toBe(0);

    const radarNoNow = computeSkillRadar({
      missions: sampleMissions,
      progressByMission: {
        m0: { bestStars: 3, lastAttemptAt: staleIso },
        m2: { bestStars: 3, lastAttemptAt: staleIso },
        m3: { bestStars: 3, lastAttemptAt: staleIso },
      },
      bonusScores: { speedShortcuts: 75 },
    });
    expect(radarNoNow.corePython).toBe(100);
    expect(radarNoNow.speedShortcuts).toBe(75);
  });

  it("computes XP curve xpForLevel(4)=800 and Barthon titles Script Rookie..Barthon Architect", () => {
    expect(xpForLevel(0)).toBe(0);
    expect(xpForLevel(1)).toBe(100);
    expect(xpForLevel(4)).toBe(800);

    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(800)).toBe(4);

    expect(titleForLevel(1)).toBe("Script Rookie");
    expect(titleForLevel(5)).toBe("Loop Runner");
    expect(titleForLevel(10)).toBe("Pythonic Crafter");
    expect(titleForLevel(15)).toBe("DataFrame Pro");
    expect(titleForLevel(20)).toBe("Pipeline Alchemist");
    expect(titleForLevel(30)).toBe("Barthon Architect");

    expect(computeLevelInfo(800)).toMatchObject({
      level: 4,
      title: "Script Rookie",
    });
  });
});
