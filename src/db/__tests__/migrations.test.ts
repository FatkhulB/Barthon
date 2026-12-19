import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as schema from "../schema";

const REQUIRED_BT_TABLES = [
  "bt_users",
  "bt_sync_logs",
  "bt_user_mission_progress",
  "bt_mission_attempts",
  "bt_spaced_repetition_items",
  "bt_saved_drafts",
  "bt_dojo_records",
  "bt_daily_activity_log",
  "bt_mock_exam_sessions",
  "bt_leaderboard_entries",
];

function readMigration(filename: string): string {
  return readFileSync(
    join(process.cwd(), "supabase", "migrations", filename),
    "utf8",
  ).toLowerCase();
}

describe("Supabase bt_* SQL migrations & Drizzle schema", () => {
  it("declares idempotent DDL, RLS on all bt_* tables, opt-in leaderboard filter, and auth trigger", () => {
    const m1 = readMigration("0001_barthon_schema.sql");
    const m2 = readMigration("0002_barthon_grants_rls.sql");
    const m3 = readMigration("0003_barthon_leaderboard.sql");
    const m4 = readMigration("0004_barthon_auth_bootstrap.sql");
    const allSql = [m1, m2, m3, m4].join("\n");

    for (const tbl of REQUIRED_BT_TABLES) {
      expect(allSql).toContain(`create table if not exists public.${tbl}`);
      expect(allSql).toContain(`alter table public.${tbl} enable row level security`);
    }

    expect(m1).toContain("leaderboard_opt_in boolean not null default false");
    expect(m1).toContain("primary key (user_id, client_sync_id)");
    expect(m2).toContain("drop policy if exists");
    expect(m2).toMatch(/auth\.uid\(\)/);
    expect(m3).toContain("leaderboard_opt_in");
    expect(m3).toContain("power((lvl + 1)::numeric, 1.5)");
    expect(m3).toContain("security definer");
    expect(m4).toContain("drop trigger if exists");
    expect(m4).toContain("on auth.users");

    expect(m3).toContain("script rookie");
    expect(m3).not.toContain("row rookie");
    expect(m4).toContain("on_auth_user_created_bt");
    expect(m4).not.toContain("on_auth_user_created_bq");

    expect(schema.btUsers).toBeDefined();
    expect(schema.btSyncLogs).toBeDefined();
    expect(schema.btSavedDrafts).toBeDefined();
    expect(schema.btLeaderboardEntries).toBeDefined();
  });
});
