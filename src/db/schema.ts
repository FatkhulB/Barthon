import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const btUsers = pgTable("bt_users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull().default("Barthon Learner"),
  styleMode: text("style_mode").notNull().default("concise"),
  osKeymap: text("os_keymap").notNull().default("mac"),
  theme: text("theme").notNull().default("light"),
  audioEnabled: boolean("audio_enabled").notNull().default(false),
  reducedMotion: boolean("reduced_motion").notNull().default(false),
  leaderboardOptIn: boolean("leaderboard_opt_in").notNull().default(false),
  preferencesUpdatedAt: timestamp("preferences_updated_at", { withTimezone: true }),
  selectedTier: smallint("selected_tier").notNull().default(0),
  preferredMode: text("preferred_mode").notNull().default("tutorial"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  learnerProfileUpdatedAt: timestamp("learner_profile_updated_at", {
    withTimezone: true,
  }),
  completedLabs: jsonb("completed_labs").$type<string[]>().notNull().default([]),
  fixedClinicBugs: jsonb("fixed_clinic_bugs")
    .$type<string[]>()
    .notNull()
    .default([]),
  placementBonus: jsonb("placement_bonus")
    .$type<Record<string, number>>()
    .notNull()
    .default({}),
  xpTotal: integer("xp_total").notNull().default(0),
  streakCurrent: integer("streak_current").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const btSyncLogs = pgTable(
  "bt_sync_logs",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    clientSyncId: text("client_sync_id").notNull(),
    summaryJson: jsonb("summary_json").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.clientSyncId] })],
);

export const btUserMissionProgress = pgTable(
  "bt_user_mission_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    missionId: text("mission_id").notNull(),
    bestStars: smallint("best_stars").notNull().default(0),
    bestEfficiencyScore: integer("best_efficiency_score").notNull().default(0),
    attemptsCount: integer("attempts_count").notNull().default(0),
    firstCompletedAt: timestamp("first_completed_at", { withTimezone: true }),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.missionId] })],
);

export const btMissionAttempts = pgTable(
  "bt_mission_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    localAttemptId: text("local_attempt_id").notNull(),
    missionId: text("mission_id").notNull(),
    submittedCode: text("submitted_code").notNull().default(""),
    diagnostics: jsonb("diagnostics").notNull().default([]),
    starsEarned: smallint("stars_earned").notNull().default(0),
    durationMs: integer("duration_ms").notNull().default(0),
    hintsUsed: smallint("hints_used").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("bt_mission_attempts_user_local_idx").on(
      t.userId,
      t.localAttemptId,
    ),
  ],
);

export const btSpacedRepetitionItems = pgTable(
  "bt_spaced_repetition_items",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    conceptKey: text("concept_key").notNull(),
    stability: real("stability").notNull().default(1),
    intervalDays: integer("interval_days").notNull().default(1),
    nextReviewAt: timestamp("next_review_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastQuality: text("last_quality").notNull().default("slow_correct"),
    reviewCount: integer("review_count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.conceptKey] })],
);

export const btSavedDrafts = pgTable("bt_saved_drafts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => btUsers.id, { onDelete: "cascade" }),
  missionId: text("mission_id").notNull(),
  snapshotJson: jsonb("snapshot_json").notNull(),
  snapshotHash: text("snapshot_hash").notNull(),
  isConflictArchive: boolean("is_conflict_archive").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const btDojoRecords = pgTable(
  "bt_dojo_records",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    arenaSlug: text("arena_slug").notNull(),
    bestScore: integer("best_score").notNull().default(0),
    bestCombo: integer("best_combo").notNull().default(0),
    bestTimeMs: integer("best_time_ms").notNull().default(0),
    accuracyPct: integer("accuracy_pct").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.arenaSlug] })],
);

export const btDailyActivityLog = pgTable(
  "bt_daily_activity_log",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    dateKey: text("date_key").notNull(),
    xpEarned: integer("xp_earned").notNull().default(0),
    sessionsCount: integer("sessions_count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.dateKey] })],
);

export const btMockExamSessions = pgTable(
  "bt_mock_exam_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => btUsers.id, { onDelete: "cascade" }),
    localExamId: text("local_exam_id").notNull(),
    seed: text("seed").notNull(),
    scorePct: integer("score_pct").notNull(),
    starsBreakdown: jsonb("stars_breakdown").notNull(),
    radarSnapshot: jsonb("radar_snapshot").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("bt_mock_exam_sessions_user_local_uniq").on(
      t.userId,
      t.localExamId,
    ),
  ],
);

export const btLeaderboardEntries = pgTable("bt_leaderboard_entries", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => btUsers.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull().default("Barthon Learner"),
  selectedTier: smallint("selected_tier").notNull().default(0),
  xpTotal: integer("xp_total").notNull().default(0),
  level: integer("level").notNull().default(1),
  levelTitle: text("level_title").notNull().default("Script Rookie"),
  streakCurrent: integer("streak_current").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  missionsCompleted: integer("missions_completed").notNull().default(0),
  totalStars: integer("total_stars").notNull().default(0),
  completedLabsCount: integer("completed_labs_count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
