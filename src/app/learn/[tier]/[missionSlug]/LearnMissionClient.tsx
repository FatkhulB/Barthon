"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { defaultCatalog } from "@/data";
import { computeLessonPosition } from "@/lib/learning/lesson-position";
import { PythonStudio } from "@/components/studio";
import { TierOnboardingModal } from "@/components/mascot/TierOnboardingModal";

interface LearnMissionClientProps {
  missionSlug: string;
  initialBranchId?: string;
  initialSeed?: string;
  initialMode?: "tutorial" | "challenge";
}

export function LearnMissionClient({
  missionSlug,
  initialBranchId,
  initialSeed,
  initialMode = "tutorial",
}: LearnMissionClientProps) {
  const router = useRouter();
  const mission = defaultCatalog.get(missionSlug);
  const [dynamicSeed, setDynamicSeed] = useState<string | null>(initialSeed ?? null);
  const [showTierIntro, setShowTierIntro] = useState(false);

  const staticBranches = useMemo(
    () => (mission ? defaultCatalog.variants(mission.id) : []),
    [mission],
  );

  const branches = useMemo(() => {
    if (!mission || !dynamicSeed) return staticBranches;
    try {
      const dyn = defaultCatalog.dynamic(mission.id, dynamicSeed);
      return [...staticBranches, dyn];
    } catch {
      return staticBranches;
    }
  }, [mission, staticBranches, dynamicSeed]);

  const allMissions = useMemo(() => defaultCatalog.listMissions(), []);
  const lessonPosition = useMemo(
    () =>
      mission
        ? computeLessonPosition(
            allMissions.map((m) => ({
              id: m.id,
              tier: m.tier,
              slug: m.slug,
              title: defaultCatalog.copy(m.titleId, m.copyParams),
            })),
            mission.id,
          )
        : null,
    [allMissions, mission],
  );
  const nextMissionHref = lessonPosition?.nextHref;

  if (!mission) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h1 className="text-xl font-bold">Misi tidak ditemukan</h1>
      </main>
    );
  }

  const tierMeta = defaultCatalog.listTiers().find((t) => t.tier === mission.tier);
  const activeBranchId =
    dynamicSeed
      ? branches.find((b) => b.isDynamic)?.branchId ?? initialBranchId
      : initialBranchId ?? staticBranches[0]?.branchId;

  return (
    <main className="mx-auto max-w-[1380px] px-3 py-3 sm:px-6 sm:py-4">
      <PythonStudio
        key={`${mission.id}-${activeBranchId ?? "base"}-${dynamicSeed ?? "static"}`}
        mission={mission}
        branches={branches}
        activeBranchId={activeBranchId}
        initialMode={initialMode}
        seed={dynamicSeed ?? activeBranchId ?? "default"}
        nextMissionHref={nextMissionHref}
        lessonPosition={lessonPosition}
        onBranchChange={(branchId) => {
          setDynamicSeed(null);
          router.replace(`/learn/${mission.tier}/${mission.slug}?branch=${encodeURIComponent(branchId)}`);
        }}
        onRetryDynamic={() => {
          const nextSeed = `seed-${Math.floor(Date.now() / 1000)}`;
          setDynamicSeed(nextSeed);
        }}
      />

      {tierMeta && (
        <TierOnboardingModal
          open={showTierIntro}
          tier={tierMeta}
          title={defaultCatalog.copy(tierMeta.titleId)}
          tagline={defaultCatalog.copy(tierMeta.taglineId)}
          onClose={() => setShowTierIntro(false)}
        />
      )}
    </main>
  );
}
