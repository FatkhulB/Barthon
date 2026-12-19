import { NextResponse } from "next/server";
import { z } from "zod";
import { defaultCatalog } from "@/data";
import { syncBundleSchema } from "@/lib/entities";
import {
  createServerSupabaseClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { executeSyncMerge, SupabaseCloudRepository } from "@/lib/sync";

const syncMergeRequestSchema = z.object({
  clientSyncId: z.string().min(4).max(128),
  bundle: syncBundleSchema,
});

export async function POST(req: Request) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Payload JSON sinkronisasi tidak valid" },
        { status: 400 },
      );
    }

    const parsed = syncMergeRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload sinkronisasi tidak valid", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    if (!isServerSupabaseConfigured()) {
      return NextResponse.json(
        {
          mode: "local_only",
          message:
            "Supabase belum dikonfigurasi di .env.local. Progres tetap tersimpan aman di Local Sandbox.",
        },
        { status: 200 },
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Supabase client unavailable" }, { status: 503 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Login diperlukan untuk sinkronisasi cloud." },
        { status: 401 },
      );
    }

    const meta = (user as { user_metadata?: Record<string, unknown> }).user_metadata;
    const rawName =
      typeof meta?.full_name === "string"
        ? meta.full_name.trim()
        : typeof meta?.name === "string"
          ? meta.name.trim()
          : "";

    const repo = new SupabaseCloudRepository(supabase, {
      authDisplayNameHint: rawName ? rawName.slice(0, 60) : undefined,
      userEmail: user.email ?? undefined,
      catalog: defaultCatalog,
    });

    const result = await executeSyncMerge({
      userId: user.id,
      local: parsed.data.bundle,
      clientSyncId: parsed.data.clientSyncId,
      repo,
      catalog: defaultCatalog,
    });

    return NextResponse.json({
      ok: true,
      summary: result.summary,
      merged: result.merged,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sinkronisasi gagal" },
      { status: 500 },
    );
  }
}
