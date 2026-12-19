import type { PlaybookEntry } from "@/data/types";
import { buildPlaybookCategory } from "./builder";
import {
  PB_COLLECTIONS,
  PB_CORE_OPERATORS,
  PB_STRINGS_REGEX,
} from "./part-1";
import {
  PB_COMPREHENSIONS,
  PB_DATE_MATH,
  PB_FUNCTIONS_DECORATORS,
} from "./part-2";
import {
  PB_PD_GROUP_MERGE_WINDOW,
  PB_PD_SELECT_CLEAN,
  PB_PERF_MEMORY_SAFETY,
} from "./part-3";

export const PLAYBOOK_COPY: Record<string, string> = {};

export const PLAYBOOK_ENTRIES: PlaybookEntry[] = [
  ...buildPlaybookCategory("Core & Operators", PB_CORE_OPERATORS, PLAYBOOK_COPY),
  ...buildPlaybookCategory("Collections & Unpacking", PB_COLLECTIONS, PLAYBOOK_COPY),
  ...buildPlaybookCategory("Strings & Regex", PB_STRINGS_REGEX, PLAYBOOK_COPY),
  ...buildPlaybookCategory("Date, Time & Math", PB_DATE_MATH, PLAYBOOK_COPY),
  ...buildPlaybookCategory("Comprehensions & Iteration", PB_COMPREHENSIONS, PLAYBOOK_COPY),
  ...buildPlaybookCategory("Functions & Decorators", PB_FUNCTIONS_DECORATORS, PLAYBOOK_COPY),
  ...buildPlaybookCategory("DataFrame Selection & Cleaning", PB_PD_SELECT_CLEAN, PLAYBOOK_COPY),
  ...buildPlaybookCategory("GroupBy, Merge & Window", PB_PD_GROUP_MERGE_WINDOW, PLAYBOOK_COPY),
  ...buildPlaybookCategory("Performance, Memory & Safety", PB_PERF_MEMORY_SAFETY, PLAYBOOK_COPY),
];
