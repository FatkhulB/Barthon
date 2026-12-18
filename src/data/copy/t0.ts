import { T0_01_COPY } from "./t0-01";
import { T0_02_COPY } from "./t0-02";
import { T0_03_COPY } from "./t0-03";
import { T0_04_COPY } from "./t0-04";
import { T0_05_COPY } from "./t0-05";

/**
 * Tier 0 Indonesian mission copy (one source file per mission, merged here).
 */
export const T0_COPY: Record<string, string> = {
  ...T0_01_COPY,
  ...T0_02_COPY,
  ...T0_03_COPY,
  ...T0_04_COPY,
  ...T0_05_COPY,
};
