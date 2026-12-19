import { computeLevelInfo, levelForXp, xpForLevel } from "@/lib/progress";
import type { LeaderboardRow } from "@/lib/sync";

export type LeaderboardSortKey = "xp" | "streak" | "stars";
export type RawLeaderboardEntry = LeaderboardRow;

export interface RankedLeaderboardEntry extends RawLeaderboardEntry {
  rank: number;
  levelProgressPct: number;
  xpToNextLevel: number;
}

export const LEVEL_LADDER_MILESTONES: Array<{
  minLevel: number;
  title: string;
  minXp: number;
  badgeLabel: string;
}> = [
  { minLevel: 1, title: "Script Rookie", minXp: 0, badgeLabel: "Dasar Variabel & Alur" },
  { minLevel: 5, title: "Loop Runner", minXp: xpForLevel(5), badgeLabel: "Koleksi & Fungsi" },
  { minLevel: 10, title: "Dict Crafter", minXp: xpForLevel(10), badgeLabel: "Komprehensi & Regex" },
  { minLevel: 15, title: "Pandas Pro", minXp: xpForLevel(15), badgeLabel: "DataFrame & Analytics" },
  { minLevel: 20, title: "Pipeline Alchemist", minXp: xpForLevel(20), badgeLabel: "Generator, Dataclass & ETL" },
  { minLevel: 30, title: "Barthon Architect", minXp: xpForLevel(30), badgeLabel: "OOP, NumPy & Optimasi" },
];

export function filterOptedInLeaderboardRows(
  rows: RawLeaderboardEntry[],
): RawLeaderboardEntry[] {
  return rows.filter((row) => row.leaderboardOptIn === true);
}

export function compareLeaderboardRows(
  a: RawLeaderboardEntry,
  b: RawLeaderboardEntry,
  sortBy: LeaderboardSortKey = "xp",
): number {
  if (sortBy === "streak") {
    if (b.streakCurrent !== a.streakCurrent) return b.streakCurrent - a.streakCurrent;
    if (b.longestStreak !== a.longestStreak) return b.longestStreak - a.longestStreak;
    if (b.xpTotal !== a.xpTotal) return b.xpTotal - a.xpTotal;
  } else if (sortBy === "stars") {
    if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
    if (b.missionsCompleted !== a.missionsCompleted) {
      return b.missionsCompleted - a.missionsCompleted;
    }
    if (b.xpTotal !== a.xpTotal) return b.xpTotal - a.xpTotal;
  } else {
    const lvlA = levelForXp(a.xpTotal);
    const lvlB = levelForXp(b.xpTotal);
    if (lvlB !== lvlA) return lvlB - lvlA;
    if (b.xpTotal !== a.xpTotal) return b.xpTotal - a.xpTotal;
    if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
    if (b.streakCurrent !== a.streakCurrent) return b.streakCurrent - a.streakCurrent;
  }
  return a.updatedAt.localeCompare(b.updatedAt);
}

export function enrichRankedEntry(
  row: RawLeaderboardEntry,
  rank: number,
): RankedLeaderboardEntry {
  const safeXp = Math.max(0, Math.round(row.xpTotal));
  const computed = computeLevelInfo(safeXp);
  return {
    ...row,
    xpTotal: safeXp,
    level: computed.level,
    levelTitle: computed.title,
    rank,
    levelProgressPct: computed.progressPct,
    xpToNextLevel: Math.max(0, computed.nextLevelXp - computed.currentLevelXp),
  };
}

export function rankLeaderboardEntries(
  rows: RawLeaderboardEntry[],
  options: {
    tierFilter?: 0 | 1 | 2 | 3 | 4 | 5 | "all";
    sortBy?: LeaderboardSortKey;
  } = {},
): RankedLeaderboardEntry[] {
  const { tierFilter = "all", sortBy = "xp" } = options;
  const optedIn = filterOptedInLeaderboardRows(rows);
  const filtered =
    tierFilter === "all" ? optedIn : optedIn.filter((r) => r.selectedTier === tierFilter);
  const sorted = [...filtered].sort((a, b) => compareLeaderboardRows(a, b, sortBy));
  return sorted.map((row, idx) => enrichRankedEntry(row, idx + 1));
}
