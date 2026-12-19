import type { MissionCatalog } from "@/lib/catalog";
import {
  DEFAULT_LEARNER_PROFILE,
  DEFAULT_PREFERENCES,
  emptySyncBundle,
  isTimestampAfter,
  parseIsoTimestampMs,
  sanitizeLearnerProfile,
  type DailyActivity,
  type DojoRecord,
  type DrillItem,
  type LearnerProfile,
  type MissionAttempt,
  type MissionProgress,
  type MockExamSession,
  type SavedDraft,
  type SyncBundle,
  type UserPreferences,
} from "@/lib/entities";
import { computeBundleXp, computeStreaksFromActivity } from "@/lib/progress";

export interface MergeSummary {
  idempotentReplay: boolean;
  clientSyncId: string;
  missionsMerged: number;
  draftsSynced: number;
  conflictArchivesCreated: number;
  xpTotal: number;
  streakCurrent: number;
  longestStreak: number;
}

export interface MergeResult {
  merged: SyncBundle;
  conflictArchives: SavedDraft[];
  summary: MergeSummary;
}

export function mergePreferences(
  local: UserPreferences,
  cloud: UserPreferences | null,
): UserPreferences {
  if (!cloud) {
    const localMs = parseIsoTimestampMs(local.updatedAt);
    return localMs !== null
      ? { ...local, updatedAt: new Date(localMs).toISOString() }
      : { ...local };
  }
  const localMs = parseIsoTimestampMs(local.updatedAt);
  const cloudMs = parseIsoTimestampMs(cloud.updatedAt);

  if (localMs !== null && (cloudMs === null || localMs > cloudMs)) {
    return {
      ...local,
      displayName: local.displayName.trim() || DEFAULT_PREFERENCES.displayName,
      updatedAt: new Date(localMs).toISOString(),
    };
  }
  return cloudMs !== null
    ? { ...cloud, updatedAt: new Date(cloudMs).toISOString() }
    : { ...cloud };
}

export function mergeLearnerProfile(
  local?: LearnerProfile,
  cloud?: LearnerProfile,
): LearnerProfile {
  const localMs = parseIsoTimestampMs(local?.updatedAt);
  const cloudMs = parseIsoTimestampMs(cloud?.updatedAt);

  if (local && localMs !== null && (cloudMs === null || localMs > cloudMs)) {
    return {
      ...sanitizeLearnerProfile(local),
      updatedAt: new Date(localMs).toISOString(),
    };
  }
  if (cloud) {
    const clean = sanitizeLearnerProfile(cloud);
    return cloudMs !== null ? { ...clean, updatedAt: new Date(cloudMs).toISOString() } : clean;
  }
  if (local) {
    return sanitizeLearnerProfile(local);
  }
  return { ...DEFAULT_LEARNER_PROFILE };
}

function mergeUniqueStrings(a?: string[], b?: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...(a ?? []), ...(b ?? [])]) {
    if (typeof item === "string" && item.trim() && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function mergeAttempts(
  local: MissionAttempt[],
  cloud: MissionAttempt[],
): MissionAttempt[] {
  const byId = new Map<string, MissionAttempt>();
  for (const attempt of [...cloud, ...local]) {
    if (!byId.has(attempt.localAttemptId)) {
      byId.set(attempt.localAttemptId, attempt);
    }
  }
  return Array.from(byId.values()).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}

function mergeMockExams(
  local: MockExamSession[],
  cloud: MockExamSession[],
): MockExamSession[] {
  const byId = new Map<string, MockExamSession>();
  for (const s of [...cloud, ...local]) {
    const prev = byId.get(s.localExamId);
    if (!prev || s.scorePct > prev.scorePct) byId.set(s.localExamId, s);
  }
  return Array.from(byId.values())
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 50);
}

function mergePlacementBonus(
  local?: Record<string, number>,
  cloud?: Record<string, number>,
): Record<string, number> {
  const out: Record<string, number> = { ...(cloud ?? {}) };
  for (const [k, v] of Object.entries(local ?? {})) {
    if (typeof v === "number" && Number.isFinite(v)) {
      out[k] = Math.min(100, Math.max(0, Math.max(out[k] ?? 0, v)));
    }
  }
  return out;
}

/**
 * Pure deterministic idempotent Guest-to-Cloud Merge.
 */
export function mergeLocalAndCloud(
  local: SyncBundle,
  cloudInput: SyncBundle | null,
  clientSyncId: string,
  catalog?: MissionCatalog,
  now: Date = new Date(),
): MergeResult {
  if (cloudInput && cloudInput.processedSyncIds.includes(clientSyncId)) {
    const streaks = computeStreaksFromActivity(cloudInput.activityLog, now);
    return {
      merged: cloudInput,
      conflictArchives: [],
      summary: {
        idempotentReplay: true,
        clientSyncId,
        missionsMerged: 0,
        draftsSynced: 0,
        conflictArchivesCreated: 0,
        xpTotal: computeBundleXp(cloudInput, catalog),
        streakCurrent: streaks.currentStreak,
        longestStreak: streaks.longestStreak,
      },
    };
  }

  const cloud = cloudInput ?? emptySyncBundle();

  const mergedProgress: Record<string, MissionProgress> = { ...cloud.progress };
  let missionsMerged = 0;
  for (const [mId, loc] of Object.entries(local.progress)) {
    const cld = mergedProgress[mId];
    if (!cld) {
      mergedProgress[mId] = { ...loc };
      missionsMerged++;
    } else {
      const nextStars = Math.max(cld.bestStars, loc.bestStars) as 0 | 1 | 2 | 3;
      const nextEff = Math.max(cld.bestEfficiencyScore, loc.bestEfficiencyScore);
      if (nextStars !== cld.bestStars || nextEff !== cld.bestEfficiencyScore) {
        missionsMerged++;
      }
      mergedProgress[mId] = {
        missionId: mId,
        bestStars: nextStars,
        bestEfficiencyScore: nextEff,
        attemptsCount: Math.max(cld.attemptsCount, loc.attemptsCount),
        isBoss: cld.isBoss || loc.isBoss,
        firstCompletedAt: cld.firstCompletedAt ?? loc.firstCompletedAt,
        lastAttemptAt: isTimestampAfter(loc.lastAttemptAt, cld.lastAttemptAt)
          ? loc.lastAttemptAt
          : cld.lastAttemptAt,
      };
    }
  }

  const mergedDrafts: Record<string, SavedDraft> = { ...cloud.drafts };
  const conflictArchives: SavedDraft[] = [];
  let draftsSynced = 0;
  for (const [mId, locDraft] of Object.entries(local.drafts)) {
    const cldDraft = mergedDrafts[mId];
    if (!cldDraft) {
      mergedDrafts[mId] = { ...locDraft };
      draftsSynced++;
    } else if (
      isTimestampAfter(locDraft.updatedAt, cldDraft.updatedAt) &&
      locDraft.snapshotHash !== cldDraft.snapshotHash
    ) {
      conflictArchives.push({ ...cldDraft, isConflictArchive: true });
      mergedDrafts[mId] = { ...locDraft };
      draftsSynced++;
    }
  }

  const mergedDrills: Record<string, DrillItem> = { ...cloud.drillItems };
  for (const [k, locItem] of Object.entries(local.drillItems)) {
    const cldItem = mergedDrills[k];
    if (!cldItem || locItem.reviewCount >= cldItem.reviewCount) {
      mergedDrills[k] = { ...locItem };
    }
  }

  const mergedDojo: Record<string, DojoRecord> = { ...cloud.dojoRecords };
  for (const [slug, locRec] of Object.entries(local.dojoRecords)) {
    const cldRec = mergedDojo[slug];
    if (!cldRec) {
      mergedDojo[slug] = { ...locRec };
    } else {
      mergedDojo[slug] = {
        arenaSlug: slug,
        bestScore: Math.max(cldRec.bestScore, locRec.bestScore),
        bestCombo: Math.max(cldRec.bestCombo, locRec.bestCombo),
        bestTimeMs:
          cldRec.bestTimeMs === 0
            ? locRec.bestTimeMs
            : locRec.bestTimeMs === 0
              ? cldRec.bestTimeMs
              : Math.min(cldRec.bestTimeMs, locRec.bestTimeMs),
        accuracyPct: Math.max(cldRec.accuracyPct, locRec.accuracyPct),
        updatedAt: isTimestampAfter(locRec.updatedAt, cldRec.updatedAt)
          ? locRec.updatedAt
          : cldRec.updatedAt,
      };
    }
  }

  const mergedActivity: Record<string, DailyActivity> = { ...cloud.activityLog };
  for (const [dateKey, locDay] of Object.entries(local.activityLog)) {
    const cldDay = mergedActivity[dateKey];
    mergedActivity[dateKey] = cldDay
      ? {
          dateKey,
          xpEarned: Math.max(cldDay.xpEarned, locDay.xpEarned),
          sessionsCount: Math.max(cldDay.sessionsCount, locDay.sessionsCount),
        }
      : { ...locDay };
  }

  const merged: SyncBundle = {
    progress: mergedProgress,
    attempts: mergeAttempts(local.attempts, cloud.attempts),
    drafts: mergedDrafts,
    drillItems: mergedDrills,
    dojoRecords: mergedDojo,
    activityLog: mergedActivity,
    preferences: mergePreferences(
      local.preferences,
      cloudInput ? cloudInput.preferences : null,
    ),
    learnerProfile: mergeLearnerProfile(local.learnerProfile, cloudInput?.learnerProfile),
    completedLabs: mergeUniqueStrings(local.completedLabs, cloud.completedLabs),
    fixedClinicBugs: mergeUniqueStrings(local.fixedClinicBugs, cloud.fixedClinicBugs),
    placementBonus: mergePlacementBonus(local.placementBonus, cloud.placementBonus),
    mockExamSessions: mergeMockExams(local.mockExamSessions, cloud.mockExamSessions),
    processedSyncIds: mergeUniqueStrings(cloud.processedSyncIds, [clientSyncId]),
    processedDrillEventIds: mergeUniqueStrings(
      local.processedDrillEventIds,
      cloud.processedDrillEventIds,
    ),
  };

  const streaks = computeStreaksFromActivity(merged.activityLog, now);
  return {
    merged,
    conflictArchives,
    summary: {
      idempotentReplay: false,
      clientSyncId,
      missionsMerged,
      draftsSynced,
      conflictArchivesCreated: conflictArchives.length,
      xpTotal: computeBundleXp(merged, catalog),
      streakCurrent: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
    },
  };
}
