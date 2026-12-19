import { CLOUD_OWNER_STORAGE_KEY } from "./dexie-local-store";

export function getCloudOwnerUid(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CLOUD_OWNER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setCloudOwnerUid(uid: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (uid) {
      window.localStorage.setItem(CLOUD_OWNER_STORAGE_KEY, uid);
    } else {
      window.localStorage.removeItem(CLOUD_OWNER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}
