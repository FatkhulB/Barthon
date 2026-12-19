import type { LocalState } from "@/lib/entities";

export type { LocalState };

export interface LocalStore {
  load(): Promise<LocalState>;
  save(state: LocalState): Promise<void>;
  clear(): Promise<void>;
}
