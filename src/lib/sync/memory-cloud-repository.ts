import type { SavedDraft, SyncBundle } from "@/lib/entities";
import { computeLevelInfo } from "@/lib/progress";
import type { CloudRepository, LeaderboardRow } from "./cloud-repository";
import type { MergeResult, MergeSummary } from "./merge-logic";

interface StoredCloudUser {
  bundle: SyncBundle;
  conflictArchives: SavedDraft[];
  syncLog: Map<string, MergeSummary>;
  updatedAt: string;
}

export class MemoryCloudRepository implements CloudRepository {
  private readonly users = new Map<string, StoredCloudUser>();

  async getBundle(userId: string): Promise<SyncBundle | null> {
    const rec = this.users.get(userId);
    return rec ? structuredClone(rec.bundle) : null;
  }

  async hasSyncId(userId: string, clientSyncId: string): Promise<boolean> {
    return this.users.get(userId)?.syncLog.has(clientSyncId) ?? false;
  }

  async applyMerge(
    userId: string,
    result: MergeResult,
    clientSyncId: string,
  ): Promise<MergeSummary> {
    const existing = this.users.get(userId);
    const replaySummary = existing?.syncLog.get(clientSyncId);
    if (replaySummary) {
      return { ...replaySummary, idempotentReplay: true };
    }

    const syncLog = existing?.syncLog ?? new Map<string, MergeSummary>();
    syncLog.set(clientSyncId, { ...result.summary, idempotentReplay: false });

    const archives = [
      ...(existing?.conflictArchives ?? []),
      ...result.conflictArchives.map((d) => structuredClone(d)),
    ];

    this.users.set(userId, {
      bundle: structuredClone(result.merged),
      conflictArchives: archives,
      syncLog,
      updatedAt: new Date().toISOString(),
    });

    return result.summary;
  }

  async leaderboard(): Promise<LeaderboardRow[]> {
    const rows: LeaderboardRow[] = [];
    for (const [userId, record] of this.users.entries()) {
      const { bundle } = record;
      if (!bundle.preferences.leaderboardOptIn) continue;

      const summary = Array.from(record.syncLog.values()).at(-1);
      const xpTotal = summary?.xpTotal ?? 0;
      const lvl = computeLevelInfo(xpTotal);
      const progValues = Object.values(bundle.progress);
      rows.push({
        userId,
        displayName: bundle.preferences.displayName,
        selectedTier: bundle.learnerProfile?.selectedTier ?? 0,
        xpTotal,
        level: lvl.level,
        levelTitle: lvl.title,
        streakCurrent: summary?.streakCurrent ?? 0,
        longestStreak: summary?.longestStreak ?? 0,
        missionsCompleted: progValues.filter((p) => p.bestStars >= 1).length,
        totalStars: progValues.reduce((sum, p) => sum + p.bestStars, 0),
        completedLabsCount: bundle.completedLabs.length,
        leaderboardOptIn: true,
        updatedAt: record.updatedAt,
      });
    }
    return rows;
  }

  getConflictArchives(userId: string): SavedDraft[] {
    return structuredClone(this.users.get(userId)?.conflictArchives ?? []);
  }
}
