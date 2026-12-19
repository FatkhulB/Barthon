import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { buildMissionBundle } from "../bundle-builder";
import { t4m41Bundle } from "./41-generators-itertools";
import { t4m42Bundle } from "./42-functional-sorted-functools";
import { t4m43Bundle } from "./43-dataclass-enum-validasi";
import { t4m44Bundle } from "./44-reshape-melt-nested-json";
import { t4m45Bundle } from "./45-rekursi-hirarki-cycle";
import { t4m46Bundle } from "./46-boss-etl-pos-multicabang";

const T4_COPY_OUT: Record<string, string> = {};

const built = [
  t4m41Bundle,
  t4m42Bundle,
  t4m43Bundle,
  t4m44Bundle,
  t4m45Bundle,
  t4m46Bundle,
].map((b) => buildMissionBundle(b, T4_COPY_OUT));

export const T4_COPY: Record<string, string> = T4_COPY_OUT;
export const T4_MISSIONS: MissionSpec[] = built.map((b) => b.mission);
export const T4_BRANCHES: MissionBranchSpec[] = built.flatMap((b) => b.branches);
export const T4_DYNAMIC: Record<string, DynamicMissionGenerator> =
  Object.fromEntries(built.map((b) => [b.mission.id, b.dynamicGenerator]));
