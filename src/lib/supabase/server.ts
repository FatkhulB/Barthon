import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  getSupabasePublicKey,
  getSupabaseUrl,
  isSupabaseEnvConfigured,
} from "./env";

export function isServerSupabaseConfigured(): boolean {
  return isSupabaseEnvConfigured();
}

export async function createServerSupabaseClient() {
  const url = getSupabaseUrl();
  const key = getSupabasePublicKey();
  if (!url || !key) return null;

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>,
      ) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Safe no-op in read-only Server Component render.
        }
      },
    },
  });
}
