import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const userPreferencesSchema = z.object({
  styleMode: z.enum(["concise", "typed"]).default("concise"),
  osKeymap: z.enum(["win", "mac"]).default("mac"),
  theme: z.enum(["light", "dark", "system"]).default("light"),
  audioEnabled: z.boolean().default(false),
  reducedMotion: z.boolean().default(false),
  leaderboardOptIn: z.boolean().default(false),
  displayName: z.string().trim().max(60).default("Barthon Learner"),
  updatedAt: z.string().optional(),
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

export const DEFAULT_PREFERENCES: UserPreferences = {
  styleMode: "concise",
  osKeymap: "mac",
  theme: "light",
  audioEnabled: false,
  reducedMotion: false,
  leaderboardOptIn: false,
  displayName: "Barthon Learner",
};

export function sanitizeUserPreferences(raw: unknown): UserPreferences {
  const parsed = userPreferencesSchema.safeParse(raw);
  if (!parsed.success) return { ...DEFAULT_PREFERENCES };
  const normalizedTs = normalizeIsoTimestamp(parsed.data.updatedAt);
  const name = parsed.data.displayName.trim() || DEFAULT_PREFERENCES.displayName;
  return {
    styleMode: parsed.data.styleMode,
    osKeymap: parsed.data.osKeymap,
    theme: parsed.data.theme,
    audioEnabled: parsed.data.audioEnabled,
    reducedMotion: parsed.data.reducedMotion,
    leaderboardOptIn: parsed.data.leaderboardOptIn,
    displayName: name.slice(0, 60),
    ...(normalizedTs ? { updatedAt: normalizedTs } : {}),
  };
}
