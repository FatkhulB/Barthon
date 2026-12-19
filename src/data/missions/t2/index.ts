import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { buildMissionBundle } from "../bundle-builder";
import { t2m21Bundle } from "./21-comprehension-enumerate-zip";
import { t2m22Bundle } from "./22-pembersihan-teks-str";
import { t2m23Bundle } from "./23-regex-ekstraksi-validasi";
import { t2m24Bundle } from "./24-datetime-bisnis";
import { t2m25Bundle } from "./25-try-except-spesifik";
import { t2m26Bundle } from "./26-csv-json-hash-join";
import { t2m27Bundle } from "./27-boss-rekonsiliasi-marketplace";

const T2_COPY_OUT: Record<string, string> = {};

const built = [
  t2m21Bundle,
  t2m22Bundle,
  t2m23Bundle,
  t2m24Bundle,
  t2m25Bundle,
  t2m26Bundle,
  t2m27Bundle,
].map((b) => buildMissionBundle(b, T2_COPY_OUT));

export const T2_COPY: Record<string, string> = T2_COPY_OUT;
export const T2_MISSIONS: MissionSpec[] = built.map((b) => b.mission);
export const T2_BRANCHES: MissionBranchSpec[] = built.flatMap((b) => b.branches);
export const T2_DYNAMIC: Record<string, DynamicMissionGenerator> =
  Object.fromEntries(built.map((b) => [b.mission.id, b.dynamicGenerator]));
