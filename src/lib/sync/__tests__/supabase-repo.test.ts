import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { SupabaseCloudRepository } from "../supabase-cloud-repository";

function createStubSupabase(tables: Record<string, unknown[]>) {
  const from = (table: string) => {
    const chain: Record<string, unknown> = {
      select: () => chain,
      eq: () => chain,
      maybeSingle: async () => ({
        data: tables[table]?.[0] ?? null,
        error: null,
      }),
      then: (resolve: (val: { data: unknown[]; error: null }) => void) =>
        Promise.resolve({ data: tables[table] ?? [], error: null }).then(resolve),
    };
    return chain;
  };
  return { from } as unknown as SupabaseClient;
}

describe("SupabaseCloudRepository.getBundle()", () => {
  it("loads bt_sync_logs into processedSyncIds for idempotent replay detection", async () => {
    const repo = new SupabaseCloudRepository(
      createStubSupabase({
        bt_users: [
          {
            id: "u-1",
            style_mode: "concise",
            os_keymap: "mac",
            theme: "dark",
            audio_enabled: false,
            reduced_motion: false,
            leaderboard_opt_in: false,
            display_name: "Budi",
            selected_tier: 1,
            preferred_mode: "tutorial",
            onboarding_completed: true,
            completed_labs: [],
            fixed_clinic_bugs: [],
            placement_bonus: {},
          },
        ],
        bt_sync_logs: [
          { client_sync_id: "sync-abc-1" },
          { client_sync_id: "sync-abc-2" },
        ],
      }),
    );

    const bundle = await repo.getBundle("u-1");
    expect(bundle).not.toBeNull();
    expect(bundle?.processedSyncIds).toEqual(["sync-abc-1", "sync-abc-2"]);
    expect(bundle?.preferences.displayName).toBe("Budi");
    expect(bundle?.preferences.theme).toBe("dark");
  });
});
