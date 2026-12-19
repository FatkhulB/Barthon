import { z } from "zod";
import { missionAttemptSchema } from "./attempt";
import { dailyActivitySchema } from "./daily-activity";
import { dojoRecordSchema } from "./dojo-record";
import { savedDraftSchema } from "./draft";
import { drillItemSchema } from "./drill-item";
import { DEFAULT_LEARNER_PROFILE, learnerProfileSchema } from "./learner-profile";
import { missionProgressSchema } from "./mission-progress";
import { mockExamSessionSchema } from "./mock-exam";
import { DEFAULT_PREFERENCES, userPreferencesSchema } from "./preferences";

export const syncBundleSchema = z.object({
  progress: z.record(missionProgressSchema).default({}),
  attempts: z.array(missionAttemptSchema).default([]),
  drafts: z.record(savedDraftSchema).default({}),
  drillItems: z.record(drillItemSchema).default({}),
  dojoRecords: z.record(dojoRecordSchema).default({}),
  activityLog: z.record(dailyActivitySchema).default({}),
  preferences: userPreferencesSchema.default(DEFAULT_PREFERENCES),
  learnerProfile: learnerProfileSchema.optional(),
  completedLabs: z.array(z.string()).default([]),
  fixedClinicBugs: z.array(z.string()).default([]),
  placementBonus: z.record(z.number().min(0).max(100)).optional(),
  mockExamSessions: z.array(mockExamSessionSchema).default([]),
  processedSyncIds: z.array(z.string()).default([]),
  processedDrillEventIds: z.array(z.string()).default([]),
});

export type SyncBundle = z.infer<typeof syncBundleSchema>;
export type LocalState = SyncBundle;

export function emptySyncBundle(): SyncBundle {
  return {
    progress: {},
    attempts: [],
    drafts: {},
    drillItems: {},
    dojoRecords: {},
    activityLog: {},
    preferences: { ...DEFAULT_PREFERENCES },
    learnerProfile: { ...DEFAULT_LEARNER_PROFILE },
    completedLabs: [],
    fixedClinicBugs: [],
    placementBonus: {},
    mockExamSessions: [],
    processedSyncIds: [],
    processedDrillEventIds: [],
  };
}
