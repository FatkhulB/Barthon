import type { CatalogContent } from "@/data/types";
import { DIAGNOSTIC_COPY } from "./copy/diagnostics";
import { T0_COPY } from "./copy/t0";
import { UI_COPY } from "./copy/ui";
import { DATASETS } from "./datasets";
import {
  DYNAMIC_GENERATORS,
  MISSION_BRANCHES,
  MISSIONS,
} from "./missions";
import { T1_COPY } from "./missions/t1";
import { T2_COPY } from "./missions/t2";
import { T3_COPY } from "./missions/t3";
import { T4_COPY } from "./missions/t4";
import { T5_COPY } from "./missions/t5";
import { BOOTCAMP_TIERS } from "./tiers";

function mergeCopy(
  ...sources: Array<Record<string, string>>
): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      if (key in merged) {
        throw new Error(`DUPLICATE_COPY_KEY:${key}`);
      }
      merged[key] = value;
    }
  }
  return merged;
}

/**
 * Inert Indonesian bootcamp content injected into `createCatalog(content)`.
 */
export const content: CatalogContent = {
  tiers: BOOTCAMP_TIERS,
  datasets: DATASETS,
  missions: MISSIONS,
  branches: MISSION_BRANCHES,
  dynamicGenerators: DYNAMIC_GENERATORS,
  copy: mergeCopy(UI_COPY, DIAGNOSTIC_COPY, T0_COPY, T1_COPY, T2_COPY, T3_COPY, T4_COPY, T5_COPY),
};
