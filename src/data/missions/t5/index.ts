import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { buildMissionBundle } from "../bundle-builder";
import { t5m51Bundle } from "./51-oop-komposisi-protocol";
import { t5m52Bundle } from "./52-finansial-eksak-decimal";
import { t5m53Bundle } from "./53-whatif-sensitivitas-numpy";
import { t5m54Bundle } from "./54-memori-aliasing-deepcopy";
import { t5m55Bundle } from "./55-performa-bigo-vektorisasi";
import { t5m56Bundle } from "./56-kontrak-defensif-invarian";
import { t5m57Bundle } from "./57-boss-kelayakan-bisnis";

const T5_COPY_OUT: Record<string, string> = {};

const built = [
  t5m51Bundle,
  t5m52Bundle,
  t5m53Bundle,
  t5m54Bundle,
  t5m55Bundle,
  t5m56Bundle,
  t5m57Bundle,
].map((b) => buildMissionBundle(b, T5_COPY_OUT));

export const T5_COPY: Record<string, string> = T5_COPY_OUT;
export const T5_MISSIONS: MissionSpec[] = built.map((b) => b.mission);
export const T5_BRANCHES: MissionBranchSpec[] = built.flatMap((b) => b.branches);
export const T5_DYNAMIC: Record<string, DynamicMissionGenerator> =
  Object.fromEntries(built.map((b) => [b.mission.id, b.dynamicGenerator]));
