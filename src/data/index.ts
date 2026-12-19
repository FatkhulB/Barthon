import type { CatalogContent } from "@/data/types";
import { CAREER_COPY, CAREER_LABS } from "./career-labs";
import { CLINIC_CASES, CLINIC_COPY } from "./clinic";
import { DIAGNOSTIC_COPY } from "./copy/diagnostics";
import { T0_COPY } from "./copy/t0";
import { UI_COPY } from "./copy/ui";
import { DATASETS } from "./datasets";
import { DOJO_ARENAS, DOJO_COPY } from "./dojo";
import { DRILL_CARDS, DRILL_COPY } from "./drill";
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
import { PLACEMENT_COPY, PLACEMENT_QUESTIONS } from "./placement";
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
  clinic: CLINIC_CASES,
  dojo: DOJO_ARENAS,
  placement: PLACEMENT_QUESTIONS,
  drill: DRILL_CARDS,
  careerLabs: CAREER_LABS,
  copy: mergeCopy(
    UI_COPY,
    DIAGNOSTIC_COPY,
    T0_COPY,
    T1_COPY,
    T2_COPY,
    T3_COPY,
    T4_COPY,
    T5_COPY,
    CLINIC_COPY,
    DOJO_COPY,
    PLACEMENT_COPY,
    DRILL_COPY,
    CAREER_COPY,
  ),
};
