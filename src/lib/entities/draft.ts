import { z } from "zod";
import { normalizeIsoTimestamp } from "./iso-time";

export const draftSnapshotSchema = z.object({
  code: z.string(),
  cursor: z.number().int().min(0).default(0),
  styleMode: z.enum(["concise", "typed"]).optional(),
});

export type DraftSnapshot = z.infer<typeof draftSnapshotSchema>;

export const savedDraftSchema = z.object({
  missionId: z.string().min(1),
  snapshot: draftSnapshotSchema,
  snapshotHash: z.string().min(1),
  updatedAt: z.string(),
  isConflictArchive: z.boolean().optional(),
});

export type SavedDraft = z.infer<typeof savedDraftSchema>;

export interface SavedDraftRow {
  id?: string;
  user_id: string;
  mission_id: string;
  snapshot_json: DraftSnapshot;
  snapshot_hash: string;
  is_conflict_archive: boolean;
  updated_at: string;
}

export function hashDraftSnapshot(snapshot: DraftSnapshot): string {
  const str = JSON.stringify(snapshot);
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return (h >>> 0).toString(16);
}

export function sanitizeSavedDraft(raw: unknown): SavedDraft | null {
  const parsed = savedDraftSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    updatedAt:
      normalizeIsoTimestamp(parsed.data.updatedAt) ?? new Date(0).toISOString(),
  };
}

export function toSavedDraftRow(userId: string, draft: SavedDraft): SavedDraftRow {
  return {
    user_id: userId,
    mission_id: draft.missionId,
    snapshot_json: draft.snapshot,
    snapshot_hash: draft.snapshotHash,
    is_conflict_archive: Boolean(draft.isConflictArchive),
    updated_at: draft.updatedAt,
  };
}

export function fromSavedDraftRow(row: Partial<SavedDraftRow>): SavedDraft | null {
  return sanitizeSavedDraft({
    missionId: row.mission_id,
    snapshot: row.snapshot_json,
    snapshotHash: row.snapshot_hash,
    isConflictArchive: row.is_conflict_archive,
    updatedAt: row.updated_at ?? new Date(0).toISOString(),
  });
}
