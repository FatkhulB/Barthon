import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { buildMissionBundle } from "../bundle-builder";
import { t1m11Bundle } from "./11-float-decimal-ppn";
import { t1m12Bundle } from "./12-none-truthiness";
import { t1m13Bundle } from "./13-list-indexing-slicing";
import { t1m14Bundle } from "./14-dict-lookup-frekuensi";
import { t1m15Bundle } from "./15-tuple-unpacking-set";
import { t1m16Bundle } from "./16-def-pure-pep484";
import { t1m17Bundle } from "./17-boss-kas-kecil-kafe";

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
