import type { MissionCatalog } from "@/lib/catalog";
import {
  emptySyncBundle,
  hashDraftSnapshot,
  isTimestampAfter,
  type DailyActivity,
  type DraftSnapshot,
  type LearnerProfile,
  type LocalState,
  type MockExamSession,
  type UserPreferences,
} from "@/lib/entities";
import { scheduleFsrsReview, type FsrsQuality } from "./fsrs-lite";
import { computeLevelInfo, computeSkillRadar, type RadarAxis } from "./skill-radar";

export type ProgressEvent =
  | {
      type: "mission_completed";
      localAttemptId: string;
      missionId: string;
      submittedCode: string;
      stars: 0 | 1 | 2 | 3;
      efficiencyScore: number;
      durationMs: number;
      hintsUsed: number;
      diagnosticCodes: string[];
    }
  | {
      type: "drill_reviewed";
      eventId?: string;
      conceptKey: string;
      quality: FsrsQuality;
    }
  | { type: "clinic_bug_fixed"; bugSlug: string }
  | {
      type: "dojo_combo";
      arenaSlug: string;
      score: number;
      bestCombo: number;
      timeMs: number;
      accuracyPct: number;
    }
  | { type: "lab_completed"; labId: string }
  | { type: "capstone_completed"; capstoneSlug: string; taskId: string }
  | { type: "draft_saved"; missionId: string; snapshot: DraftSnapshot }
  | { type: "preferences_updated"; patch: Partial<UserPreferences> }
  | { type: "profile_updated"; patch: Partial<LearnerProfile> }
  | {
      type: "placement_completed";
      bonusScores: Partial<Record<RadarAxis, number>>;
      selectedTier?: 0 | 1 | 2 | 3 | 4 | 5;
    }
  | { type: "exam_completed"; session: MockExamSession };

export interface DerivedProgressSummary {
  xpTotal: number;
  levelInfo: ReturnType<typeof computeLevelInfo>;
  streakCurrent: number;
  longestStreak: number;
  radar: Record<RadarAxis, number>;
  stars: Record<string, number>;
  completedMissionsCount: number;
  totalStars: number;
  maxStars: number;
}

export function createEmptyLocalState(): LocalState {
  return emptySyncBundle();
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addLocalDays(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateKey(dt);
}

export function computeStreaksFromActivity(
  activityLog: Record<string, DailyActivity>,
  now: Date = new Date(),
): { currentStreak: number; longestStreak: number } {
  const activeKeys = Object.values(activityLog)
    .filter((a) => a.xpEarned > 0 || a.sessionsCount > 0)
    .map((a) => a.dateKey)
    .sort();

  if (activeKeys.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longest = 1;
  let run = 1;
  for (let i = 1; i < activeKeys.length; i++) {
    if (activeKeys[i] === addLocalDays(activeKeys[i - 1], 1)) {
      run++;
      if (run > longest) longest = run;
    } else if (activeKeys[i] !== activeKeys[i - 1]) {
      run = 1;
    }
  }

  const activeSet = new Set(activeKeys);
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = addLocalDays(todayKey, -1);
  let cursor = activeSet.has(todayKey)
    ? todayKey
    : activeSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  let current = 0;
  while (cursor && activeSet.has(cursor)) {
    current++;
    cursor = addLocalDays(cursor, -1);
  }

  return { currentStreak: current, longestStreak: longest };
}

export function computeBundleXp(
  state: LocalState,
  catalog?: MissionCatalog,
): number {
  let missionXp = 0;
  for (const p of Object.values(state.progress)) {
    const missionIsBoss =
      catalog?.get(p.missionId)?.isBoss ?? Boolean(p.isBoss);
    const mult = missionIsBoss ? 2 : 1;
    missionXp += p.bestStars * 10 * mult;
  }
  const drillXp = Object.values(state.drillItems).reduce(
    (sum, item) => sum + item.reviewCount * 15,
    0,
  );
  const clinicXp = state.fixedClinicBugs.length * 5;
  const dojoXp = Object.values(state.dojoRecords).reduce(
    (sum, rec) => sum + rec.bestCombo,
    0,
  );
  const labsXp = state.completedLabs.length * 25;
  return missionXp + drillXp + clinicXp + dojoXp + labsXp;
}

function recordDailyActivity(
  log: Record<string, DailyActivity>,
  now: Date,
  deltaXp: number,
): Record<string, DailyActivity> {
  const key = toLocalDateKey(now);
  const prev = log[key] ?? { dateKey: key, xpEarned: 0, sessionsCount: 0 };
  return {
    ...log,
    [key]: {
      dateKey: key,
      xpEarned: prev.xpEarned + Math.max(0, deltaXp),
      sessionsCount: prev.sessionsCount + 1,
    },
  };
}

export function recordProgressEvent(
  state: LocalState,
  event: ProgressEvent,
  catalog: MissionCatalog,
  now: Date = new Date(),
): LocalState {
  const isoNow = now.toISOString();

  switch (event.type) {
    case "mission_completed": {
      if (
        state.attempts.some((a) => a.localAttemptId === event.localAttemptId)
      ) {
        return state;
      }
      const mission = catalog.get(event.missionId);
      const isBoss = Boolean(mission?.isBoss);
      const prev = state.progress[event.missionId];
      const nextStars = Math.max(prev?.bestStars ?? 0, event.stars) as
        | 0
        | 1
        | 2
        | 3;
      const nextProg = {
        missionId: event.missionId,
        bestStars: nextStars,
        bestEfficiencyScore: Math.max(
          prev?.bestEfficiencyScore ?? 0,
          Math.round(event.efficiencyScore),
        ),
        attemptsCount: (prev?.attemptsCount ?? 0) + 1,
        isBoss,
        firstCompletedAt:
          prev?.firstCompletedAt ?? (event.stars > 0 ? isoNow : undefined),
        lastAttemptAt:
          prev && isTimestampAfter(prev.lastAttemptAt, isoNow)
            ? prev.lastAttemptAt
            : isoNow,
      };
      const prevXp = computeBundleXp(state, catalog);
      const draftState: LocalState = {
        ...state,
        progress: { ...state.progress, [event.missionId]: nextProg },
        attempts: [
          ...state.attempts,
          {
            localAttemptId: event.localAttemptId,
            missionId: event.missionId,
            submittedCode: event.submittedCode,
            diagnosticCodes: event.diagnosticCodes,
            starsEarned: event.stars,
            durationMs: Math.max(0, Math.round(event.durationMs)),
            hintsUsed: Math.max(0, Math.round(event.hintsUsed)),
            createdAt: isoNow,
          },
        ],
      };
      const deltaXp = Math.max(0, computeBundleXp(draftState, catalog) - prevXp);
      return {
        ...draftState,
        activityLog: recordDailyActivity(draftState.activityLog, now, deltaXp),
      };
    }

    case "drill_reviewed": {
      if (
        event.eventId &&
        state.processedDrillEventIds.includes(event.eventId)
      ) {
        return state;
      }
      const prev = state.drillItems[event.conceptKey] ?? {
        conceptKey: event.conceptKey,
        stability: 1,
        intervalDays: 1,
        nextReviewAt: isoNow,
        lastQuality: event.quality,
        reviewCount: 0,
      };
      const sched = scheduleFsrsReview({
        intervalDays: prev.intervalDays,
        stability: prev.stability,
        quality: event.quality,
      });
      return {
        ...state,
        drillItems: {
          ...state.drillItems,
          [event.conceptKey]: {
            conceptKey: event.conceptKey,
            stability: sched.stability,
            intervalDays: sched.intervalDays,
            nextReviewAt: sched.nextReviewAt(now).toISOString(),
            lastQuality: event.quality,
            reviewCount: prev.reviewCount + 1,
          },
        },
        processedDrillEventIds: event.eventId
          ? [...state.processedDrillEventIds, event.eventId]
          : state.processedDrillEventIds,
        activityLog: recordDailyActivity(state.activityLog, now, 15),
      };
    }

    case "clinic_bug_fixed": {
      if (state.fixedClinicBugs.includes(event.bugSlug)) return state;
      return {
        ...state,
        fixedClinicBugs: [...state.fixedClinicBugs, event.bugSlug],
        activityLog: recordDailyActivity(state.activityLog, now, 5),
      };
    }

    case "dojo_combo": {
      const prev = state.dojoRecords[event.arenaSlug];
      const nextCombo = Math.max(prev?.bestCombo ?? 0, Math.max(0, event.bestCombo));
      const deltaCombo = Math.max(0, nextCombo - (prev?.bestCombo ?? 0));
      const nextTime =
        !prev || prev.bestTimeMs === 0
          ? event.timeMs
          : event.timeMs === 0
            ? prev.bestTimeMs
            : Math.min(prev.bestTimeMs, event.timeMs);
      return {
        ...state,
        dojoRecords: {
          ...state.dojoRecords,
          [event.arenaSlug]: {
            arenaSlug: event.arenaSlug,
            bestScore: Math.max(prev?.bestScore ?? 0, Math.round(event.score)),
            bestCombo: nextCombo,
            bestTimeMs: Math.max(0, Math.round(nextTime)),
            accuracyPct: Math.max(prev?.accuracyPct ?? 0, Math.round(event.accuracyPct)),
            updatedAt: isoNow,
          },
        },
        activityLog: recordDailyActivity(state.activityLog, now, deltaCombo),
      };
    }

    case "lab_completed": {
      if (state.completedLabs.includes(event.labId)) return state;
      return {
        ...state,
        completedLabs: [...state.completedLabs, event.labId],
        activityLog: recordDailyActivity(state.activityLog, now, 25),
      };
    }

    case "capstone_completed": {
      const id = `capstone:${event.capstoneSlug}:${event.taskId}`;
      if (state.completedLabs.includes(id)) return state;
      return {
        ...state,
        completedLabs: [...state.completedLabs, id],
        activityLog: recordDailyActivity(state.activityLog, now, 25),
      };
    }

    case "draft_saved": {
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [event.missionId]: {
            missionId: event.missionId,
            snapshot: event.snapshot,
            snapshotHash: hashDraftSnapshot(event.snapshot),
            updatedAt: isoNow,
          },
        },
      };
    }

    case "preferences_updated": {
      return {
        ...state,
        preferences: {
          ...state.preferences,
          ...event.patch,
          updatedAt: isoNow,
        },
      };
    }

    case "profile_updated": {
      const base = state.learnerProfile ?? emptySyncBundle().learnerProfile!;
      return {
        ...state,
        learnerProfile: {
          ...base,
          ...event.patch,
          updatedAt: isoNow,
        },
      };
    }

    case "placement_completed": {
      const baseProfile = state.learnerProfile ?? emptySyncBundle().learnerProfile!;
      const mergedBonus: Record<string, number> = { ...(state.placementBonus ?? {}) };
      for (const [axis, val] of Object.entries(event.bonusScores)) {
        if (typeof val === "number" && Number.isFinite(val)) {
          mergedBonus[axis] = Math.max(mergedBonus[axis] ?? 0, Math.min(100, Math.max(0, val)));
        }
      }
      return {
        ...state,
        placementBonus: mergedBonus,
        learnerProfile: {
          ...baseProfile,
          onboardingCompleted: true,
          selectedTier: event.selectedTier ?? baseProfile.selectedTier,
          updatedAt: isoNow,
        },
      };
    }

    case "exam_completed": {
      const rest = state.mockExamSessions.filter(
        (s) => s.localExamId !== event.session.localExamId,
      );
      return {
        ...state,
        mockExamSessions: [event.session, ...rest].slice(0, 50),
        activityLog: recordDailyActivity(state.activityLog, now, 0),
      };
    }
  }
}

export function deriveProgressSummary(
  state: LocalState,
  catalog: MissionCatalog,
  now: Date = new Date(),
): DerivedProgressSummary {
  const xpTotal = computeBundleXp(state, catalog);
  const levelInfo = computeLevelInfo(xpTotal);
  const streaks = computeStreaksFromActivity(state.activityLog, now);
  const missions = catalog.listMissions();
  const radar = computeSkillRadar({
    missions: missions.map((m) => ({
      id: m.id,
      tier: m.tier,
      skillWeights: m.skillWeights,
    })),
    progressByMission: state.progress,
    bonusScores: state.placementBonus,
    now,
  });

  const stars: Record<string, number> = {};
  let totalStars = 0;
  let completedMissionsCount = 0;
  for (const [id, p] of Object.entries(state.progress)) {
    stars[id] = p.bestStars;
    totalStars += p.bestStars;
    if (p.bestStars >= 1) completedMissionsCount++;
  }

  return {
    xpTotal,
    levelInfo,
    streakCurrent: streaks.currentStreak,
    longestStreak: streaks.longestStreak,
    radar,
    stars,
    completedMissionsCount,
    totalStars,
    maxStars: missions.length * 3,
  };
}
