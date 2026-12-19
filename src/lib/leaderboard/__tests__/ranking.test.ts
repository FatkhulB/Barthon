import { describe, expect, it } from "vitest";
import { levelForXp, xpForLevel } from "@/lib/progress";
import {
  LEVEL_LADDER_MILESTONES,
  rankLeaderboardEntries,
  type RawLeaderboardEntry,
} from "../ranking";

const sampleRows: RawLeaderboardEntry[] = [
  {
    userId: "u1",
    displayName: "Siti",
    selectedTier: 2,
    xpTotal: 900,
    level: 5,
    levelTitle: "Loop Runner",
    streakCurrent: 4,
    longestStreak: 10,
    missionsCompleted: 12,
    totalStars: 32,
    completedLabsCount: 2,
    leaderboardOptIn: true,
    updatedAt: "2026-12-14T10:00:00Z",
  },
  {
    userId: "u2",
    displayName: "Hidden User",
    selectedTier: 5,
    xpTotal: 9999,
    level: 22,
    levelTitle: "Pipeline Alchemist",
    streakCurrent: 20,
    longestStreak: 20,
    missionsCompleted: 38,
    totalStars: 114,
    completedLabsCount: 10,
    leaderboardOptIn: false,
    updatedAt: "2026-12-14T08:00:00Z",
  },
  {
    userId: "u3",
    displayName: "Budi",
    selectedTier: 3,
    xpTotal: 1500,
    level: 7,
    levelTitle: "Loop Runner",
    streakCurrent: 9,
    longestStreak: 9,
    missionsCompleted: 18,
    totalStars: 50,
    completedLabsCount: 4,
    leaderboardOptIn: true,
    updatedAt: "2026-12-14T09:00:00Z",
  },
];

describe("Leaderboard ranking & opt-in filter", () => {
  it("excludes non-opted-in accounts and ranks by XP/streak/stars deterministically", () => {
    const byXp = rankLeaderboardEntries(sampleRows, { sortBy: "xp" });
    expect(byXp.map((r) => r.displayName)).toEqual(["Budi", "Siti"]);
    expect(byXp[0].rank).toBe(1);
    expect(byXp[1].rank).toBe(2);

    const byStreak = rankLeaderboardEntries(sampleRows, { sortBy: "streak" });
    expect(byStreak[0].displayName).toBe("Budi");

    const tier2Only = rankLeaderboardEntries(sampleRows, { tierFilter: 2 });
    expect(tier2Only.map((r) => r.displayName)).toEqual(["Siti"]);
  });

  it("keeps ladder milestones aligned with xpForLevel(minLevel) and ignores stale DB level", () => {
    for (const m of LEVEL_LADDER_MILESTONES) {
      expect(m.minXp).toBe(m.minLevel === 1 ? 0 : xpForLevel(m.minLevel));
    }
    expect(levelForXp(800)).toBe(4);
    const ranked = rankLeaderboardEntries([
      { ...sampleRows[0], userId: "stale-low-xp", xpTotal: 800, level: 99 },
      { ...sampleRows[2], userId: "higher-xp", xpTotal: 1500, level: 2 },
    ]);
    expect(ranked[0].userId).toBe("higher-xp");
    expect(ranked[1].level).toBe(4);
  });
});
