import { NextResponse } from "next/server";
import {
  rankLeaderboardEntries,
  type LeaderboardSortKey,
} from "@/lib/leaderboard/ranking";
import {
  createServerSupabaseClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { SupabaseCloudRepository } from "@/lib/sync";

function parseTierParam(raw: string | null): 0 | 1 | 2 | 3 | 4 | 5 | "all" {
  if (!raw || raw === "all") return "all";
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 5) {
    return parsed as 0 | 1 | 2 | 3 | 4 | 5;
  }
  return "all";
}

function parseSortParam(raw: string | null): LeaderboardSortKey {
  if (raw === "streak" || raw === "stars") return raw;
  return "xp";
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const tierFilter = parseTierParam(url.searchParams.get("tier"));
    const sortBy = parseSortParam(url.searchParams.get("sort"));
    const rawLimit = Number(url.searchParams.get("limit") ?? "50");
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(100, Math.round(rawLimit)) : 50;

    if (!isServerSupabaseConfigured()) {
      return NextResponse.json({
        configured: false,
        entries: [],
        currentUserEntry: null,
        totalPlayers: 0,
        signedInEmail: null,
      });
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({
        configured: false,
        entries: [],
        currentUserEntry: null,
        totalPlayers: 0,
        signedInEmail: null,
      });
    }

    let currentUserId: string | null = null;
    let signedInEmail: string | null = null;
    try {
      const { data: authData } = await supabase.auth.getUser();
      currentUserId = authData.user?.id ?? null;
      signedInEmail = authData.user?.email ?? null;
    } catch {
      currentUserId = null;
      signedInEmail = null;
    }

    const repo = new SupabaseCloudRepository(supabase);
    const rows = (await repo.leaderboard()).map((row) => ({
      ...row,
      isCurrentUser: Boolean(currentUserId && row.userId === currentUserId),
    }));

    const rankedAll = rankLeaderboardEntries(rows, { tierFilter, sortBy });
    const currentUserEntry = rankedAll.find((r) => r.isCurrentUser) ?? null;

    return NextResponse.json({
      configured: true,
      entries: rankedAll.slice(0, limit),
      currentUserEntry,
      totalPlayers: rankedAll.length,
      signedInEmail,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memuat leaderboard" },
      { status: 500 },
    );
  }
}
