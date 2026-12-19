import React from "react";
import { notFound } from "next/navigation";
import { defaultCatalog } from "@/data";
import { LearnMissionClient } from "./LearnMissionClient";

interface LearnMissionPageProps {
  params: Promise<{ tier: string; missionSlug: string }>;
  searchParams: Promise<{ branch?: string; seed?: string; mode?: string }>;
}

export default async function LearnMissionPage({
  params,
  searchParams,
}: LearnMissionPageProps) {
  const { missionSlug } = await params;
  const { branch, seed, mode } = await searchParams;

  const mission = defaultCatalog.get(missionSlug);
  if (!mission) {
    notFound();
  }

  return (
    <LearnMissionClient
      missionSlug={mission.slug}
      initialBranchId={branch}
      initialSeed={seed}
      initialMode={mode === "challenge" ? "challenge" : "tutorial"}
    />
  );
}
