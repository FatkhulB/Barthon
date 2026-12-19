import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { buildMissionBundle } from "../bundle-builder";
import {
  t1m11Bundle,
  t1m12Bundle,
  t1m13Bundle,
  t1m14Bundle,
  t1m15Bundle,
  t1m16Bundle,
  t1m17Bundle,
} from "./bundles-11-17";

const T1_COPY_OUT: Record<string, string> = {};

const built = [
  t1m11Bundle,
  t1m12Bundle,
  t1m13Bundle,
  t1m14Bundle,
  t1m15Bundle,
  t1m16Bundle,
  t1m17Bundle,
].map((b) => buildMissionBundle(b, T1_COPY_OUT));

export const T1_COPY: Record<string, string> = T1_COPY_OUT;
export const T1_MISSIONS: MissionSpec[] = built.map((b) => b.mission);
export const T1_BRANCHES: MissionBranchSpec[] = built.flatMap((b) => b.branches);
export const T1_DYNAMIC: Record<string, DynamicMissionGenerator> =
  Object.fromEntries(built.map((b) => [b.mission.id, b.dynamicGenerator]));
