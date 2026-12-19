import React from "react";
import { notFound } from "next/navigation";
import { defaultCatalog } from "@/data";
import { CapstoneRunner } from "@/components/capstone/CapstoneRunner";

interface CapstoneDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CapstoneDetailPage({ params }: CapstoneDetailPageProps) {
  const { slug } = await params;
  const capstone = defaultCatalog.capstone(slug);
  if (!capstone) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <CapstoneRunner capstone={capstone} />
    </main>
  );
}
