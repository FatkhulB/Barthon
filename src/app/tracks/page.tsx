import React from "react";
import { defaultCatalog } from "@/data";
import {
  ContinuousRoadmap,
  type RoadmapCareerLab,
  type RoadmapChapter,
} from "@/components/roadmap/ContinuousRoadmap";

function buildRoadmapProps(): {
  chapters: RoadmapChapter[];
  careerLabs: RoadmapCareerLab[];
} {
  const chapters: RoadmapChapter[] = defaultCatalog.listTiers().map((tier) => ({
    tier: tier.tier,
    title: defaultCatalog.copy(tier.titleId),
    tagline: defaultCatalog.copy(tier.taglineId),
    focusSkills: tier.focusSkills,
    missions: defaultCatalog.listMissions(tier.tier).map((m) => ({
      id: m.id,
      tier: m.tier,
      slug: m.slug,
      moduleCode: m.moduleCode,
      title: defaultCatalog.copy(m.titleId, m.copyParams),
      subtitle: defaultCatalog.copy(m.subtitleId, m.copyParams),
      isBoss: m.isBoss,
      estimatedMinutes: m.estimatedMinutes,
      branchCount: defaultCatalog.variants(m.id).length,
    })),
  }));

  const careerLabs: RoadmapCareerLab[] = defaultCatalog.careerLabs().map((lab) => ({
    slug: lab.slug,
    targetRole: lab.targetRole,
    title: defaultCatalog.copy(lab.titleId),
    subtitle: defaultCatalog.copy(lab.subtitleId),
    challengeCount: lab.challenges.length,
    labHref: lab.labHref,
  }));

  return { chapters, careerLabs };
}

export default function TracksPage() {
  const { chapters, careerLabs } = buildRoadmapProps();
  return (
    <main>
      <ContinuousRoadmap chapters={chapters} careerLabs={careerLabs} />
    </main>
  );
}
