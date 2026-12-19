import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { buildMissionBundle } from "../bundle-builder";
import { t3m31Bundle } from "./31-series-dataframe-loc";
import { t3m32Bundle } from "./32-missing-values-str-dt";
import { t3m33Bundle } from "./33-groupby-named-agg";
import { t3m34Bundle } from "./34-merge-anti-fanout";
import { t3m35Bundle } from "./35-window-pivot-pareto";
import { t3m36Bundle } from "./36-boss-dashboard-nasional";

const T3_COPY_OUT: Record<string, string> = {};

const built = [
  t3m31Bundle,
  t3m32Bundle,
  t3m33Bundle,
  t3m34Bundle,
  t3m35Bundle,
  t3m36Bundle,
].map((b) => buildMissionBundle(b, T3_COPY_OUT));

export const T3_COPY: Record<string, string> = T3_COPY_OUT;
export const T3_MISSIONS: MissionSpec[] = built.map((b) => b.mission);
export const T3_BRANCHES: MissionBranchSpec[] = built.flatMap((b) => b.branches);
export const T3_DYNAMIC: Record<string, DynamicMissionGenerator> =
  Object.fromEntries(built.map((b) => [b.mission.id, b.dynamicGenerator]));
