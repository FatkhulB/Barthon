import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const learnerProfileSchema = z.object({
  onboardingCompleted: z.boolean().default(false),
  selectedTier: z
    .union([
      z.literal(0),
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
    ])
    .default(0),
  preferredMode: z.enum(["tutorial", "challenge"]).default("tutorial"),
  updatedAt: z.string().optional(),
});

export type LearnerProfile = z.infer<typeof learnerProfileSchema>;

export const DEFAULT_LEARNER_PROFILE: LearnerProfile = {
  onboardingCompleted: false,
  selectedTier: 0,
  preferredMode: "tutorial",
};

export function sanitizeLearnerProfile(raw: unknown): LearnerProfile {
  const parsed = learnerProfileSchema.safeParse(raw);
  if (!parsed.success) return { ...DEFAULT_LEARNER_PROFILE };
  const normalizedTs = normalizeIsoTimestamp(parsed.data.updatedAt);
  return {
    onboardingCompleted: parsed.data.onboardingCompleted,
    selectedTier: parsed.data.selectedTier,
    preferredMode: parsed.data.preferredMode,
    ...(normalizedTs ? { updatedAt: normalizedTs } : {}),
  };
}
