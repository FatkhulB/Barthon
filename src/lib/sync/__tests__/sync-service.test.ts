import { describe, expect, it } from "vitest";
import { createCatalog, type MissionCatalog } from "@/lib/catalog";
import type { CatalogContent } from "@/lib/catalog/types";
import { emptySyncBundle, type SyncBundle } from "@/lib/entities";
import { MemoryCloudRepository } from "../memory-cloud-repository";
import { executeSyncMerge } from "../sync-service";

function testCatalog(): MissionCatalog {
  const content: CatalogContent = {
    tiers: [],
    datasets: [],
    missions: [],
    branches: [],
    dynamicGenerators: {},
    copy: {},
    clinic: [],
    dojo: [],
    placement: [],
    drill: [],
    careerLabs: [],
  };
  return createCatalog(content);
}

describe("Cloud sync service with MemoryCloudRepository", () => {
  it("isolates User A and User B strictly across reads, writes, replays, and opt-in leaderboard", async () => {
    const repo = new MemoryCloudRepository();
    const catalog = testCatalog();

    const bundleA: SyncBundle = {
      ...emptySyncBundle(),
      preferences: {
        ...emptySyncBundle().preferences,
        displayName: "User Alpha",
        leaderboardOptIn: true,
        updatedAt: "2026-12-14T10:00:00Z",
      },
      progress: {
        "m-1": {
          missionId: "m-1",
          bestStars: 3,
          bestEfficiencyScore: 98,
          attemptsCount: 1,
          lastAttemptAt: "2026-12-14T10:00:00Z",
        },
      },
    };

    const bundleB: SyncBundle = {
      ...emptySyncBundle(),
      preferences: {
        ...emptySyncBundle().preferences,
        displayName: "User Beta",
        leaderboardOptIn: false,
        updatedAt: "2026-12-14T10:05:00Z",
      },
      progress: {
        "m-2": {
          missionId: "m-2",
          bestStars: 2,
          bestEfficiencyScore: 80,
          attemptsCount: 1,
          lastAttemptAt: "2026-12-14T10:05:00Z",
        },
      },
    };

    const resA = await executeSyncMerge({
      userId: "user-a",
      local: bundleA,
      clientSyncId: "sync-shared-id-1",
      repo,
      catalog,
    });
    expect(resA.summary.xpTotal).toBe(30);

    // Same clientSyncId on User B is independent of User A
    const resB = await executeSyncMerge({
      userId: "user-b",
      local: bundleB,
      clientSyncId: "sync-shared-id-1",
      repo,
      catalog,
    });
    expect(resB.summary.idempotentReplay).toBe(false);
    expect(resB.summary.xpTotal).toBe(20);
    expect(resB.merged.progress["m-1"]).toBeUndefined();

    // Replay on User A returns idempotent replay and stays isolated from B
    const replayA = await executeSyncMerge({
      userId: "user-a",
      local: bundleA,
      clientSyncId: "sync-shared-id-1",
      repo,
      catalog,
    });
    expect(replayA.summary.idempotentReplay).toBe(true);
    expect(replayA.merged.progress["m-2"]).toBeUndefined();

    // Only User Alpha (opted in) appears on public leaderboard
    const board = await repo.leaderboard();
    expect(board).toHaveLength(1);
    expect(board[0].displayName).toBe("User Alpha");
  });
});
