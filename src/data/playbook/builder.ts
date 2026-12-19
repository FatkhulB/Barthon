import type { PlaybookCategory, PlaybookEntry, TierId } from "@/data/types";

export interface RawPlaybookItem {
  slug: string;
  name: string;
  tier: TierId;
  indoAlias?: string;
  syntax: string;
  summary: string;
  pitfall: string;
  logicDisplay: string;
  logicExplanation: string;
  whyUseThis: string;
  alternativeVs: string;
  datasetId: string;
  exampleCode: string;
  relatedSlugs: string[];
}

export function buildPlaybookCategory(
  category: PlaybookCategory,
  items: RawPlaybookItem[],
  copyOut: Record<string, string>,
): PlaybookEntry[] {
  return items.map((it) => {
    const p = `pb.${it.slug}`;
    copyOut[`${p}.sum`] = it.summary;
    copyOut[`${p}.pit`] = it.pitfall;
    copyOut[`${p}.log`] = it.logicExplanation;
    copyOut[`${p}.why`] = it.whyUseThis;
    copyOut[`${p}.alt`] = it.alternativeVs;
    return {
      slug: it.slug,
      name: it.name,
      category,
      tier: it.tier,
      indoAlias: it.indoAlias,
      syntax: it.syntax,
      summaryId: `${p}.sum`,
      pitfallId: `${p}.pit`,
      logicDisplay: it.logicDisplay,
      logicExplanationId: `${p}.log`,
      whyUseThisId: `${p}.why`,
      alternativeVsId: `${p}.alt`,
      datasetId: it.datasetId,
      exampleCode: it.exampleCode,
      relatedSlugs: it.relatedSlugs,
    };
  });
}
