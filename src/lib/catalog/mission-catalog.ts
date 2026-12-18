import type { DatasetSpec } from "@/lib/python";
import type {
  CapstoneSpec,
  CareerLabSpec,
  CatalogContent,
  ClinicCase,
  DeepLessonSpec,
  DojoArena,
  DrillCard,
  LabKind,
  LabSpec,
  MissionBranchSpec,
  MissionCatalog,
  MissionSpec,
  PlacementQuestion,
  PlaybookEntry,
  TierId,
  TierMeta,
} from "./types";

function interpolateCopy(
  template: string,
  params?: Record<string, string | number | boolean>,
): string {
  if (!params) return template;
  return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (match, key: string) => {
    const val = params[key];
    return val === undefined ? match : String(val);
  });
}

function buildDynamicDatasetId(missionId: string, seed: string): string {
  return `__dyn|${encodeURIComponent(missionId)}|${encodeURIComponent(seed)}`;
}

function parseDynamicDatasetId(
  id: string,
): { missionId: string; seed: string } | null {
  if (!id.startsWith("__dyn|")) return null;
  const parts = id.split("|");
  if (parts.length !== 3) return null;
  return {
    missionId: decodeURIComponent(parts[1]),
    seed: decodeURIComponent(parts[2]),
  };
}

/**
 * Creates a read-only `MissionCatalog` over injected inert `CatalogContent`.
 */
export function createCatalog(content: CatalogContent): MissionCatalog {
  const tiers = [...content.tiers].sort((a, b) => a.tier - b.tier);
  const datasetsById = new Map<string, DatasetSpec>(
    content.datasets.map((d) => [d.id, d]),
  );
  const dynamicDatasetsById = new Map<string, DatasetSpec>();

  const missionByKey = new Map<string, MissionSpec>();
  const parentIdByBranchKey = new Map<string, string>();
  const branchesByParent = new Map<string, MissionBranchSpec[]>();

  for (const m of content.missions) {
    missionByKey.set(m.id, m);
    missionByKey.set(m.slug, m);
  }

  for (const b of content.branches) {
    const list = branchesByParent.get(b.parentMissionId) ?? [];
    list.push(b);
    branchesByParent.set(b.parentMissionId, list);
    parentIdByBranchKey.set(b.branchId, b.parentMissionId);
    parentIdByBranchKey.set(b.mission.id, b.parentMissionId);
    parentIdByBranchKey.set(b.mission.slug, b.parentMissionId);

    if (!missionByKey.has(b.branchId)) {
      missionByKey.set(b.branchId, b.mission);
    }
    if (!missionByKey.has(b.mission.id)) {
      missionByKey.set(b.mission.id, b.mission);
    }
    if (!missionByKey.has(b.mission.slug)) {
      missionByKey.set(b.mission.slug, b.mission);
    }
  }

  for (const list of branchesByParent.values()) {
    list.sort((a, b) => a.branchIndex - b.branchIndex);
  }

  const clinicList: ClinicCase[] = content.clinic ?? [];
  const clinicBySlug = new Map(clinicList.map((c) => [c.slug, c]));
  const dojoList: DojoArena[] = content.dojo ?? [];
  const placementList: PlacementQuestion[] = content.placement ?? [];
  const drillList: DrillCard[] = content.drill ?? [];
  const careerLabList: CareerLabSpec[] = content.careerLabs ?? [];
  const labList: LabSpec[] = content.labs ?? [];
  const capstoneList: CapstoneSpec[] = content.capstones ?? [];
  const capstoneBySlug = new Map(capstoneList.map((c) => [c.slug, c]));
  const playbookList: PlaybookEntry[] = content.playbook ?? [];
  const playbookBySlug = new Map(playbookList.map((p) => [p.slug, p]));

  const resolveParentMission = (id: string): MissionSpec | undefined => {
    const direct = content.missions.find((m) => m.id === id || m.slug === id);
    if (direct) return direct;
    const parentId = parentIdByBranchKey.get(id);
    if (!parentId) return undefined;
    return content.missions.find((m) => m.id === parentId);
  };

  const catalog: MissionCatalog = {
    listTiers(): TierMeta[] {
      return [...tiers];
    },

    listMissions(tier?: TierId): MissionSpec[] {
      const list =
        tier === undefined
          ? [...content.missions]
          : content.missions.filter((m) => m.tier === tier);
      return list.sort((a, b) =>
        a.tier !== b.tier
          ? a.tier - b.tier
          : a.moduleCode.localeCompare(b.moduleCode),
      );
    },

    get(idOrSlug: string): MissionSpec | undefined {
      return missionByKey.get(idOrSlug);
    },

    variants(id: string): MissionBranchSpec[] {
      const parent = resolveParentMission(id);
      if (!parent) return [];
      return [...(branchesByParent.get(parent.id) ?? [])];
    },

    dynamic(id: string, seed: string): MissionBranchSpec {
      const parent = resolveParentMission(id);
      if (!parent) {
        throw new Error(`UNKNOWN_MISSION_ID:${id}`);
      }
      const generator = content.dynamicGenerators?.[parent.id];
      if (!generator) {
        throw new Error(`MISSING_DYNAMIC_GENERATOR:${parent.id}`);
      }
      const baseDataset = datasetsById.get(parent.datasetId);
      if (!baseDataset) {
        throw new Error(`UNKNOWN_BASE_DATASET:${parent.datasetId}`);
      }

      const generated = generator(parent, baseDataset, seed);
      if (generated.datasetOverride) {
        const dynDatasetId = buildDynamicDatasetId(parent.id, seed);
        const datasetWithId: DatasetSpec = {
          ...generated.datasetOverride,
          id: dynDatasetId,
        };
        dynamicDatasetsById.set(dynDatasetId, datasetWithId);
        return {
          ...generated,
          isDynamic: true,
          seed,
          datasetOverride: datasetWithId,
          mission: {
            ...generated.mission,
            datasetId: dynDatasetId,
          },
        };
      }

      return {
        ...generated,
        isDynamic: true,
        seed,
      };
    },

    deepLesson(id: string): DeepLessonSpec {
      const mission = missionByKey.get(id);
      if (!mission) {
        throw new Error(`UNKNOWN_MISSION_ID:${id}`);
      }
      return mission.deepLesson;
    },

    dataset(id: string): DatasetSpec {
      const base = datasetsById.get(id);
      if (base) return base;
      const dynCached = dynamicDatasetsById.get(id);
      if (dynCached) return dynCached;
      const parsed = parseDynamicDatasetId(id);
      if (parsed) {
        const generated = catalog.dynamic(parsed.missionId, parsed.seed);
        if (generated.datasetOverride) return generated.datasetOverride;
      }
      throw new Error(`UNKNOWN_DATASET_ID:${id}`);
    },

    copy(
      id: string,
      params?: Record<string, string | number | boolean>,
    ): string {
      const raw = content.copy[id];
      if (raw === undefined) return id;
      return interpolateCopy(raw, params);
    },

    hasCopy(id: string): boolean {
      return typeof content.copy[id] === "string";
    },

    clinicCases(): ClinicCase[] {
      return [...clinicList];
    },

    clinicCase(slug: string): ClinicCase | undefined {
      return clinicBySlug.get(slug);
    },

    dojoArenas(): DojoArena[] {
      return [...dojoList];
    },

    placementQuestions(): PlacementQuestion[] {
      return [...placementList];
    },

    drillCards(): DrillCard[] {
      return [...drillList];
    },

    careerLabs(): CareerLabSpec[] {
      return [...careerLabList];
    },

    labs(kind?: LabKind): LabSpec[] {
      if (!kind) return [...labList];
      return labList.filter((l) => l.kind === kind);
    },

    capstones(): CapstoneSpec[] {
      return [...capstoneList];
    },

    capstone(slug: string): CapstoneSpec | undefined {
      return capstoneBySlug.get(slug);
    },

    playbook(): PlaybookEntry[] {
      return [...playbookList];
    },

    playbookEntry(slug: string): PlaybookEntry | undefined {
      return playbookBySlug.get(slug);
    },
  };

  return catalog;
}
