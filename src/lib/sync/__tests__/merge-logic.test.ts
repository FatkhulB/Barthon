import { describe, expect, it } from "vitest";
import { createCatalog, type MissionCatalog } from "@/lib/catalog";
import type { CatalogContent } from "@/lib/catalog/types";
import { emptySyncBundle, hashDraftSnapshot, type SyncBundle } from "@/lib/entities";
import { mergeLocalAndCloud } from "../merge-logic";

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

describe("Cloud sync merge logic (Review Focus #5)", () => {
  it("replays same clientSyncId idempotently without doubling XP or attempts", () => {
    const catalog = testCatalog();
    const local: SyncBundle = {
      ...emptySyncBundle(),
      progress: {
        m1: {
          missionId: "m1",
          bestStars: 3,
          bestEfficiencyScore: 95,
          attemptsCount: 2,
          isBoss: false,
          lastAttemptAt: "2026-12-14T10:00:00Z",
        },
      },
      attempts: [
        {
          localAttemptId: "att-1",
          missionId: "m1",
          submittedCode: "x = 1",
          diagnosticCodes: [],
          starsEarned: 3,
          durationMs: 1000,
          hintsUsed: 0,
          createdAt: "2026-12-14T10:00:00Z",
        },
      ],
    };

    const first = mergeLocalAndCloud(local, null, "sync-abc-1", catalog);
    expect(first.summary.idempotentReplay).toBe(false);
    expect(first.summary.xpTotal).toBe(30);
    expect(first.merged.attempts).toHaveLength(1);

    const replay = mergeLocalAndCloud(local, first.merged, "sync-abc-1", catalog);
    expect(replay.summary.idempotentReplay).toBe(true);
    expect(replay.summary.xpTotal).toBe(30);
    expect(replay.merged.attempts).toHaveLength(1);
    expect(replay.conflictArchives).toHaveLength(0);
  });

  it("archives older conflicting cloud draft instead of silently overwriting", () => {
    const catalog = testCatalog();
    const oldSnap = { code: "total = 1", cursor: 11 };
    const newSnap = { code: "total = 2", cursor: 11 };

    const cloud: SyncBundle = {
      ...emptySyncBundle(),
      drafts: {
        m1: {
          missionId: "m1",
          snapshot: oldSnap,
          snapshotHash: hashDraftSnapshot(oldSnap),
          updatedAt: "2026-12-14T08:00:00Z",
        },
      },
    };
    const local: SyncBundle = {
      ...emptySyncBundle(),
      drafts: {
        m1: {
          missionId: "m1",
          snapshot: newSnap,
          snapshotHash: hashDraftSnapshot(newSnap),
          updatedAt: "2026-12-14T12:00:00Z",
        },
      },
    };

    const out = mergeLocalAndCloud(local, cloud, "sync-draft-1", catalog);
    expect(out.merged.drafts["m1"].snapshot.code).toBe("total = 2");
    expect(out.conflictArchives).toHaveLength(1);
    expect(out.conflictArchives[0].isConflictArchive).toBe(true);
    expect(out.conflictArchives[0].snapshot.code).toBe("total = 1");
  });

  it("never lets untouched local defaults clobber timestamped cloud preferences", () => {
    const catalog = testCatalog();
    const cloud: SyncBundle = {
      ...emptySyncBundle(),
      preferences: {
        styleMode: "typed",
        osKeymap: "win",
        theme: "dark",
        audioEnabled: true,
        reducedMotion: true,
        leaderboardOptIn: true,
        displayName: "Siti Analyst",
        updatedAt: "2026-12-14T09:00:00Z",
      },
    };
    const untouchedLocal = emptySyncBundle(); // updatedAt is undefined

    const out = mergeLocalAndCloud(untouchedLocal, cloud, "sync-pref-1", catalog);
    expect(out.merged.preferences.styleMode).toBe("typed");
    expect(out.merged.preferences.theme).toBe("dark");
    expect(out.merged.preferences.leaderboardOptIn).toBe(true);
    expect(out.merged.preferences.displayName).toBe("Siti Analyst");

    const customizedLocal: SyncBundle = {
      ...emptySyncBundle(),
      preferences: {
        ...emptySyncBundle().preferences,
        styleMode: "concise",
        displayName: "Budi SQL",
        updatedAt: "2026-12-14T17:00:00+07:00",
      },
    };
    const out2 = mergeLocalAndCloud(customizedLocal, cloud, "sync-pref-2", catalog);
    expect(out2.merged.preferences.styleMode).toBe("concise");
    expect(out2.merged.preferences.displayName).toBe("Budi SQL");
  });
});
