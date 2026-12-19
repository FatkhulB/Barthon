import Dexie, { type Table } from "dexie";
import {
  emptySyncBundle,
  syncBundleSchema,
  type DailyActivity,
  type DojoRecord,
  type DrillItem,
  type LocalState,
  type MissionAttempt,
  type MissionProgress,
  type SavedDraft,
  type UserPreferences,
} from "@/lib/entities";
import type { LocalStore } from "./local-store";

interface MetaEntry {
  key: string;
  value: unknown;
}

type StoredPreferencesRow = UserPreferences & { id: string };

class BarthonDatabase extends Dexie {
  progress!: Table<MissionProgress, string>;
  attempts!: Table<MissionAttempt, string>;
  drafts!: Table<SavedDraft, string>;
  drillItems!: Table<DrillItem, string>;
  dojoRecords!: Table<DojoRecord, string>;
  activityLog!: Table<DailyActivity, string>;
  preferences!: Table<StoredPreferencesRow, string>;
  meta!: Table<MetaEntry, string>;

  constructor() {
    super("barthon_sandbox_v1");
    this.version(1).stores({
      progress: "missionId, bestStars, lastAttemptAt",
      attempts: "localAttemptId, missionId, createdAt",
      drafts: "missionId, updatedAt",
      drillItems: "conceptKey, nextReviewAt",
      dojoRecords: "arenaSlug, bestScore",
      activityLog: "dateKey",
      preferences: "id",
      meta: "key",
    });
  }
}

let dbInstance: BarthonDatabase | null = null;

export function getBarthonDb(): BarthonDatabase | null {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  if (!dbInstance) {
    dbInstance = new BarthonDatabase();
  }
  return dbInstance;
}

export const CLOUD_OWNER_STORAGE_KEY = "barthon:cloud_owner_uid";

export class DexieLocalStore implements LocalStore {
  async load(): Promise<LocalState> {
    const db = getBarthonDb();
    if (!db) return emptySyncBundle();

    const [
      progRows,
      attemptRows,
      draftRows,
      drillRows,
      dojoRows,
      actRows,
      prefRow,
      metaRows,
    ] = await Promise.all([
      db.progress.toArray(),
      db.attempts.toArray(),
      db.drafts.toArray(),
      db.drillItems.toArray(),
      db.dojoRecords.toArray(),
      db.activityLog.toArray(),
      db.preferences.get("local"),
      db.meta.toArray(),
    ]);

    const meta = new Map(metaRows.map((m) => [m.key, m.value]));
    const parsed = syncBundleSchema.safeParse({
      progress: Object.fromEntries(progRows.map((p) => [p.missionId, p])),
      attempts: attemptRows,
      drafts: Object.fromEntries(draftRows.map((d) => [d.missionId, d])),
      drillItems: Object.fromEntries(drillRows.map((d) => [d.conceptKey, d])),
      dojoRecords: Object.fromEntries(dojoRows.map((r) => [r.arenaSlug, r])),
      activityLog: Object.fromEntries(actRows.map((a) => [a.dateKey, a])),
      preferences: prefRow ?? emptySyncBundle().preferences,
      learnerProfile: meta.get("learnerProfile"),
      completedLabs: meta.get("completedLabs") ?? [],
      fixedClinicBugs: meta.get("fixedClinicBugs") ?? [],
      placementBonus: meta.get("placementBonus") ?? {},
      mockExamSessions: meta.get("mockExamSessions") ?? [],
      processedSyncIds: meta.get("processedSyncIds") ?? [],
      processedDrillEventIds: meta.get("processedDrillEventIds") ?? [],
    });

    return parsed.success ? parsed.data : emptySyncBundle();
  }

  async save(state: LocalState): Promise<void> {
    const db = getBarthonDb();
    if (!db) return;

    const clean = syncBundleSchema.parse(state);
    await db.transaction(
      "rw",
      [
        db.progress,
        db.attempts,
        db.drafts,
        db.drillItems,
        db.dojoRecords,
        db.activityLog,
        db.preferences,
        db.meta,
      ],
      async () => {
        await Promise.all([
          db.progress.clear(),
          db.attempts.clear(),
          db.drafts.clear(),
          db.drillItems.clear(),
          db.dojoRecords.clear(),
          db.activityLog.clear(),
        ]);

        const progList = Object.values(clean.progress);
        const draftList = Object.values(clean.drafts);
        const drillList = Object.values(clean.drillItems);
        const dojoList = Object.values(clean.dojoRecords);
        const actList = Object.values(clean.activityLog);

        if (progList.length > 0) await db.progress.bulkPut(progList);
        if (clean.attempts.length > 0) await db.attempts.bulkPut(clean.attempts);
        if (draftList.length > 0) await db.drafts.bulkPut(draftList);
        if (drillList.length > 0) await db.drillItems.bulkPut(drillList);
        if (dojoList.length > 0) await db.dojoRecords.bulkPut(dojoList);
        if (actList.length > 0) await db.activityLog.bulkPut(actList);

        await db.preferences.put({ ...clean.preferences, id: "local" });
        await db.meta.bulkPut([
          { key: "learnerProfile", value: clean.learnerProfile ?? emptySyncBundle().learnerProfile },
          { key: "completedLabs", value: clean.completedLabs },
          { key: "fixedClinicBugs", value: clean.fixedClinicBugs },
          { key: "placementBonus", value: clean.placementBonus ?? {} },
          { key: "mockExamSessions", value: clean.mockExamSessions },
          { key: "processedSyncIds", value: clean.processedSyncIds },
          { key: "processedDrillEventIds", value: clean.processedDrillEventIds },
        ]);
      },
    );
  }

  async clear(): Promise<void> {
    const db = getBarthonDb();
    if (!db) return;
    await db.transaction(
      "rw",
      [
        db.progress,
        db.attempts,
        db.drafts,
        db.drillItems,
        db.dojoRecords,
        db.activityLog,
        db.preferences,
        db.meta,
      ],
      async () => {
        await Promise.all([
          db.progress.clear(),
          db.attempts.clear(),
          db.drafts.clear(),
          db.drillItems.clear(),
          db.dojoRecords.clear(),
          db.activityLog.clear(),
          db.preferences.clear(),
          db.meta.clear(),
        ]);
      },
    );
  }
}
