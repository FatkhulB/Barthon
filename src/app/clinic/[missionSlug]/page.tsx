import React from "react";
import { notFound } from "next/navigation";
import { defaultCatalog } from "@/data";
import { ClinicInspector } from "@/components/clinic/ClinicInspector";

interface ClinicDetailPageProps {
  params: Promise<{ missionSlug: string }>;
}

export default async function ClinicDetailPage({ params }: ClinicDetailPageProps) {
  const { missionSlug } = await params;
  const clinicCase = defaultCatalog.clinicCase(missionSlug);
  if (!clinicCase) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <ClinicInspector clinicCase={clinicCase} />
    </main>
  );
}
