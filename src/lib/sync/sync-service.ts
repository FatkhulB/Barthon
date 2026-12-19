import type { MissionCatalog } from "@/lib/catalog";
import type { SyncBundle } from "@/lib/entities";
import type { CloudRepository } from "./cloud-repository";
import { mergeLocalAndCloud, type MergeResult } from "./merge-logic";

export interface ExecuteSyncMergeInput {
  userId: string;
  local: SyncBundle;
  clientSyncId: string;
  repo: CloudRepository;
  catalog?: MissionCatalog;
  now?: Date;
}

export async function executeSyncMerge(
  input: ExecuteSyncMergeInput,
): Promise<MergeResult> {
  const cloud = await input.repo.getBundle(input.userId);
  if (cloud && (await input.repo.hasSyncId(input.userId, input.clientSyncId))) {
    return mergeLocalAndCloud(
      input.local,
      cloud,
      input.clientSyncId,
      input.catalog,
      input.now,
    );
  }

  const mergeResult = mergeLocalAndCloud(
    input.local,
    cloud,
    input.clientSyncId,
    input.catalog,
    input.now,
  );
  const summary = await input.repo.applyMerge(
    input.userId,
    mergeResult,
    input.clientSyncId,
  );
  return { ...mergeResult, summary };
}
