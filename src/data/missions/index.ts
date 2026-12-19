import type {
  DynamicMissionGenerator,
  MissionBranchSpec,
  MissionSpec,
} from "@/data/types";
import { mission01VariabelAritmetika } from "./t0/01-variabel-aritmetika";
import {
  generateDynamic01,
  mission01Branches,
} from "./t0/01-variabel-aritmetika.branches";
import { mission02PemdasDivmod } from "./t0/02-pemdas-divmod";
import {
  generateDynamic02,
  mission02Branches,
} from "./t0/02-pemdas-divmod.branches";
import { mission03TeksFstring } from "./t0/03-teks-fstring";
import {
  generateDynamic03,
  mission03Branches,
} from "./t0/03-teks-fstring.branches";
import { mission04IfElifLogika } from "./t0/04-if-elif-logika";
import {
  generateDynamic04,
  mission04Branches,
} from "./t0/04-if-elif-logika.branches";
import { mission05LoopRekapWarung } from "./t0/05-loop-rekap-warung";
import {
  generateDynamic05,
  mission05Branches,
} from "./t0/05-loop-rekap-warung.branches";
import { T1_BRANCHES, T1_DYNAMIC, T1_MISSIONS } from "./t1";
import { T2_BRANCHES, T2_DYNAMIC, T2_MISSIONS } from "./t2";
import { T3_BRANCHES, T3_DYNAMIC, T3_MISSIONS } from "./t3";
import { T4_BRANCHES, T4_DYNAMIC, T4_MISSIONS } from "./t4";
import { T5_BRANCHES, T5_DYNAMIC, T5_MISSIONS } from "./t5";

export const MISSIONS: MissionSpec[] = [
  mission01VariabelAritmetika,
  mission02PemdasDivmod,
  mission03TeksFstring,
  mission04IfElifLogika,
  mission05LoopRekapWarung,
  ...T1_MISSIONS,
  ...T2_MISSIONS,
  ...T3_MISSIONS,
  ...T4_MISSIONS,
  ...T5_MISSIONS,
];

export const MISSION_BRANCHES: MissionBranchSpec[] = [
  ...mission01Branches,
  ...mission02Branches,
  ...mission03Branches,
  ...mission04Branches,
  ...mission05Branches,
  ...T1_BRANCHES,
  ...T2_BRANCHES,
  ...T3_BRANCHES,
  ...T4_BRANCHES,
  ...T5_BRANCHES,
];

export const DYNAMIC_GENERATORS: Record<string, DynamicMissionGenerator> = {
  [mission01VariabelAritmetika.id]: generateDynamic01,
  [mission02PemdasDivmod.id]: generateDynamic02,
  [mission03TeksFstring.id]: generateDynamic03,
  [mission04IfElifLogika.id]: generateDynamic04,
  [mission05LoopRekapWarung.id]: generateDynamic05,
  ...T1_DYNAMIC,
  ...T2_DYNAMIC,
  ...T3_DYNAMIC,
  ...T4_DYNAMIC,
  ...T5_DYNAMIC,
};
