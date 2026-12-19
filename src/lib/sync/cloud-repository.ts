import type { SyncBundle } from "@/lib/entities";
import type { MergeResult, MergeSummary } from "./merge-logic";

export interface LeaderboardRow {
  userId?: string;
  displayName: string;
  selectedTier: 0 | 1 | 2 | 3 | 4 | 5;
  xpTotal: number;
  level: number;
  levelTitle: string;
  streakCurrent: number;
  longestStreak: number;
  missionsCompleted: number;
  totalStars: number;
  completedLabsCount: number;
  leaderboardOptIn: boolean;
  updatedAt: string;
  isCurrentUser?: boolean;
  isLocalPreview?: boolean;
}

export interface CloudRepository {
  getBundle(userId: string): Promise<SyncBundle | null>;
  applyMerge(
    userId: string,
    result: MergeResult,
    clientSyncId: string,
  ): Promise<MergeSummary>;
  hasSyncId(userId: string, clientSyncId: string): Promise<boolean>;
  leaderboard(): Promise<LeaderboardRow[]>;
}
