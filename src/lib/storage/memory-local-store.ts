import { emptySyncBundle, syncBundleSchema, type LocalState } from "@/lib/entities";
import type { LocalStore } from "./local-store";

export class MemoryLocalStore implements LocalStore {
  private snapshot: LocalState;

  constructor(initial?: LocalState) {
    this.snapshot = initial
      ? syncBundleSchema.parse(structuredClone(initial))
      : emptySyncBundle();
  }

  async load(): Promise<LocalState> {
    return structuredClone(this.snapshot);
  }

  async save(state: LocalState): Promise<void> {
    this.snapshot = syncBundleSchema.parse(structuredClone(state));
  }

  async clear(): Promise<void> {
    this.snapshot = emptySyncBundle();
  }
}
