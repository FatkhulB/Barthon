import type { SupabaseClient } from "@supabase/supabase-js";
import type { MissionCatalog } from "@/lib/catalog";
import {
  DEFAULT_PREFERENCES,
  emptySyncBundle,
  fromDailyActivityRow,
  fromDojoRecordRow,
  fromDrillItemRow,
  fromMissionAttemptRow,
  fromMissionProgressRow,
  fromMockExamSessionRow,
  fromSavedDraftRow,
  normalizeIsoTimestamp,
  sanitizeLearnerProfile,
  toDailyActivityRow,
  toDojoRecordRow,
  toDrillItemRow,
  toMissionAttemptRow,
  toMissionProgressRow,
  toMockExamSessionRow,
  toSavedDraftRow,
  type SyncBundle,
} from "@/lib/entities";
import type { CloudRepository, LeaderboardRow } from "./cloud-repository";
import type { MergeResult, MergeSummary } from "./merge-logic";

export interface SupabaseRepoOptions {
  authDisplayNameHint?: string;
  userEmail?: string;
  catalog?: MissionCatalog;
}

export class SupabaseCloudRepository implements CloudRepository {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly opts: SupabaseRepoOptions = {},
  ) {}

  async hasSyncId(userId: string, clientSyncId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("bt_sync_logs")
      .select("client_sync_id")
      .eq("client_sync_id", clientSyncId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      throw new Error(`SYNC_LOG_CHECK_FAILED:${error.message}`);
    }
    return Boolean(data);
  }

  async getBundle(userId: string): Promise<SyncBundle | null> {
    const [
      userRes,
      progRes,
      attemptRes,
      draftRes,
      drillRes,
      dojoRes,
      actRes,
      examRes,
      syncLogRes,
    ] = await Promise.all([
      this.supabase.from("bt_users").select("*").eq("id", userId).maybeSingle(),
      this.supabase.from("bt_user_mission_progress").select("*").eq("user_id", userId),
      this.supabase.from("bt_mission_attempts").select("*").eq("user_id", userId),
      this.supabase
        .from("bt_saved_drafts")
        .select("*")
        .eq("user_id", userId)
        .eq("is_conflict_archive", false),
      this.supabase.from("bt_spaced_repetition_items").select("*").eq("user_id", userId),
      this.supabase.from("bt_dojo_records").select("*").eq("user_id", userId),
      this.supabase.from("bt_daily_activity_log").select("*").eq("user_id", userId),
      this.supabase.from("bt_mock_exam_sessions").select("*").eq("user_id", userId),
      this.supabase.from("bt_sync_logs").select("client_sync_id").eq("user_id", userId),
    ]);

    const firstErr =
      userRes.error ??
      progRes.error ??
      attemptRes.error ??
      draftRes.error ??
      drillRes.error ??
      dojoRes.error ??
      actRes.error ??
      examRes.error ??
      syncLogRes.error;
    if (firstErr) {
      throw new Error(`CLOUD_BUNDLE_LOAD_FAILED:${firstErr.message}`);
    }

    if (!userRes.data) return null;

    const u = userRes.data as Record<string, unknown>;
    const prefsTs = normalizeIsoTimestamp(
      typeof u.preferences_updated_at === "string" ? u.preferences_updated_at : undefined,
    );
    const profTs = normalizeIsoTimestamp(
      typeof u.learner_profile_updated_at === "string"
        ? u.learner_profile_updated_at
        : undefined,
    );

    const progress: SyncBundle["progress"] = {};
    for (const row of progRes.data ?? []) {
      const mapped = fromMissionProgressRow(row);
      if (mapped) progress[mapped.missionId] = mapped;
    }

    const attempts = (attemptRes.data ?? [])
      .map((r) => fromMissionAttemptRow(r))
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const drafts: SyncBundle["drafts"] = {};
    for (const row of draftRes.data ?? []) {
      const mapped = fromSavedDraftRow(row);
      if (mapped) drafts[mapped.missionId] = mapped;
    }

    const drillItems: SyncBundle["drillItems"] = {};
    for (const row of drillRes.data ?? []) {
      const mapped = fromDrillItemRow(row);
      if (mapped) drillItems[mapped.conceptKey] = mapped;
    }

    const dojoRecords: SyncBundle["dojoRecords"] = {};
    for (const row of dojoRes.data ?? []) {
      const mapped = fromDojoRecordRow(row);
      if (mapped) dojoRecords[mapped.arenaSlug] = mapped;
    }

    const activityLog: SyncBundle["activityLog"] = {};
    for (const row of actRes.data ?? []) {
      const mapped = fromDailyActivityRow(row);
      if (mapped) activityLog[mapped.dateKey] = mapped;
    }

    const mockExamSessions = (examRes.data ?? [])
      .map((r) => fromMockExamSessionRow(r))
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      ...emptySyncBundle(),
      progress,
      attempts,
      drafts,
      drillItems,
      dojoRecords,
      activityLog,
      mockExamSessions,
      preferences: {
        styleMode: u.style_mode === "typed" ? "typed" : "concise",
        osKeymap: u.os_keymap === "win" ? "win" : "mac",
        theme:
          u.theme === "dark" || u.theme === "system" ? u.theme : "light",
        audioEnabled: Boolean(u.audio_enabled),
        reducedMotion: Boolean(u.reduced_motion),
        leaderboardOptIn: Boolean(u.leaderboard_opt_in),
        displayName:
          typeof u.display_name === "string" && u.display_name.trim()
            ? u.display_name.trim()
            : this.opts.authDisplayNameHint || DEFAULT_PREFERENCES.displayName,
        ...(prefsTs ? { updatedAt: prefsTs } : {}),
      },
      learnerProfile: sanitizeLearnerProfile({
        onboardingCompleted: Boolean(u.onboarding_completed),
        selectedTier: typeof u.selected_tier === "number" ? u.selected_tier : 0,
        preferredMode: u.preferred_mode === "challenge" ? "challenge" : "tutorial",
        updatedAt: profTs,
      }),
      completedLabs: Array.isArray(u.completed_labs)
        ? u.completed_labs.filter((v): v is string => typeof v === "string")
        : [],
      fixedClinicBugs: Array.isArray(u.fixed_clinic_bugs)
        ? u.fixed_clinic_bugs.filter((v): v is string => typeof v === "string")
        : [],
      placementBonus:
        u.placement_bonus && typeof u.placement_bonus === "object"
          ? (u.placement_bonus as Record<string, number>)
          : {},
      processedSyncIds: (syncLogRes.data ?? [])
        .map((r) => String((r as Record<string, unknown>).client_sync_id ?? ""))
        .filter(Boolean),
    };
  }

  async applyMerge(
    userId: string,
    result: MergeResult,
    clientSyncId: string,
  ): Promise<MergeSummary> {
    const assertOk = (label: string, res: { error?: { message: string } | null }) => {
      if (res.error) throw new Error(`SYNC_WRITE_${label}:${res.error.message}`);
    };

    const m = result.merged;
    const safeEmail =
      this.opts.userEmail?.trim() || `${userId}@local.barthon`;

    assertOk(
      "USERS",
      await this.supabase.from("bt_users").upsert(
        {
          id: userId,
          email: safeEmail,
          display_name: m.preferences.displayName,
          style_mode: m.preferences.styleMode,
          os_keymap: m.preferences.osKeymap,
          theme: m.preferences.theme,
          audio_enabled: m.preferences.audioEnabled,
          reduced_motion: m.preferences.reducedMotion,
          leaderboard_opt_in: m.preferences.leaderboardOptIn,
          preferences_updated_at: m.preferences.updatedAt ?? null,
          selected_tier: m.learnerProfile?.selectedTier ?? 0,
          preferred_mode: m.learnerProfile?.preferredMode ?? "tutorial",
          onboarding_completed: m.learnerProfile?.onboardingCompleted ?? false,
          learner_profile_updated_at: m.learnerProfile?.updatedAt ?? null,
          completed_labs: m.completedLabs,
          fixed_clinic_bugs: m.fixedClinicBugs,
          placement_bonus: m.placementBonus ?? {},
          xp_total: result.summary.xpTotal,
          streak_current: result.summary.streakCurrent,
          longest_streak: result.summary.longestStreak,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      ),
    );

    const progRows = Object.values(m.progress).map((p) =>
      toMissionProgressRow(userId, p),
    );
    if (progRows.length > 0) {
      assertOk(
        "PROGRESS",
        await this.supabase
          .from("bt_user_mission_progress")
          .upsert(progRows, { onConflict: "user_id,mission_id" }),
      );
    }

    const attemptRows = m.attempts.map((a) => toMissionAttemptRow(userId, a));
    if (attemptRows.length > 0) {
      assertOk(
        "ATTEMPTS",
        await this.supabase
          .from("bt_mission_attempts")
          .upsert(attemptRows, { onConflict: "user_id,local_attempt_id" }),
      );
    }

    const drillRows = Object.values(m.drillItems).map((d) =>
      toDrillItemRow(userId, d),
    );
    if (drillRows.length > 0) {
      assertOk(
        "DRILL",
        await this.supabase
          .from("bt_spaced_repetition_items")
          .upsert(drillRows, { onConflict: "user_id,concept_key" }),
      );
    }

    const dojoRows = Object.values(m.dojoRecords).map((r) =>
      toDojoRecordRow(userId, r),
    );
    if (dojoRows.length > 0) {
      assertOk(
        "DOJO",
        await this.supabase
          .from("bt_dojo_records")
          .upsert(dojoRows, { onConflict: "user_id,arena_slug" }),
      );
    }

    const actRows = Object.values(m.activityLog).map((a) =>
      toDailyActivityRow(userId, a),
    );
    if (actRows.length > 0) {
      assertOk(
        "ACTIVITY",
        await this.supabase
          .from("bt_daily_activity_log")
          .upsert(actRows, { onConflict: "user_id,date_key" }),
      );
    }

    const examRows = m.mockExamSessions.map((e) =>
      toMockExamSessionRow(userId, e),
    );
    if (examRows.length > 0) {
      assertOk(
        "EXAMS",
        await this.supabase
          .from("bt_mock_exam_sessions")
          .upsert(examRows, { onConflict: "user_id,local_exam_id" }),
      );
    }

    const { data: existingDrafts, error: existingDraftsErr } = await this.supabase
      .from("bt_saved_drafts")
      .select("id, mission_id")
      .eq("user_id", userId)
      .eq("is_conflict_archive", false);
    if (existingDraftsErr) {
      throw new Error(`SYNC_READ_DRAFTS:${existingDraftsErr.message}`);
    }
    const draftIdByMission = new Map<string, string>();
    for (const row of existingDrafts ?? []) {
      if (row.mission_id && row.id) draftIdByMission.set(row.mission_id, row.id);
    }

    for (const draft of Object.values(m.drafts)) {
      const existingId = draftIdByMission.get(draft.missionId);
      const row = toSavedDraftRow(userId, draft);
      if (existingId) {
        assertOk(
          "DRAFT_UPDATE",
          await this.supabase
            .from("bt_saved_drafts")
            .update({
              snapshot_json: row.snapshot_json,
              snapshot_hash: row.snapshot_hash,
              updated_at: row.updated_at,
            })
            .eq("id", existingId)
            .eq("user_id", userId),
        );
      } else {
        assertOk(
          "DRAFT_INSERT",
          await this.supabase.from("bt_saved_drafts").insert(row),
        );
      }
    }

    if (result.conflictArchives.length > 0) {
      assertOk(
        "DRAFT_ARCHIVES",
        await this.supabase.from("bt_saved_drafts").insert(
          result.conflictArchives.map((a) =>
            toSavedDraftRow(userId, { ...a, isConflictArchive: true }),
          ),
        ),
      );
    }

    assertOk(
      "SYNC_LOG",
      await this.supabase.from("bt_sync_logs").insert({
        client_sync_id: clientSyncId,
        user_id: userId,
        summary_json: result.summary,
      }),
    );

    return result.summary;
  }

  async leaderboard(): Promise<LeaderboardRow[]> {
    const { data, error } = await this.supabase
      .from("bt_leaderboard_entries")
      .select(
        "user_id, display_name, selected_tier, xp_total, level, level_title, streak_current, longest_streak, missions_completed, total_stars, completed_labs_count, updated_at",
      )
      .order("xp_total", { ascending: false })
      .limit(200);
    if (error) {
      throw new Error(`LEADERBOARD_FETCH_FAILED:${error.message}`);
    }
    return (data ?? []).map((row) => ({
      userId: String(row.user_id),
      displayName: String(row.display_name || "Barthon Learner"),
      selectedTier: Math.min(5, Math.max(0, Number(row.selected_tier ?? 0))) as
        | 0
        | 1
        | 2
        | 3
        | 4
        | 5,
      xpTotal: Number(row.xp_total ?? 0),
      level: Number(row.level ?? 1),
      levelTitle: String(row.level_title || "Script Rookie"),
      streakCurrent: Number(row.streak_current ?? 0),
      longestStreak: Number(row.longest_streak ?? 0),
      missionsCompleted: Number(row.missions_completed ?? 0),
      totalStars: Number(row.total_stars ?? 0),
      completedLabsCount: Number(row.completed_labs_count ?? 0),
      leaderboardOptIn: true,
      updatedAt: String(row.updated_at || new Date(0).toISOString()),
    }));
  }
}
