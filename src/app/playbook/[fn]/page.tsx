import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AlertTriangle, Sparkles } from "lucide-react";
import { defaultCatalog } from "@/data";
import { PlaybookSandbox } from "@/components/playbook/PlaybookSandbox";
import { RichInlineText } from "@/components/ui/RichInlineText";

interface PlaybookDetailPageProps {
  params: Promise<{ fn: string }>;
}

export default async function PlaybookDetailPage({ params }: PlaybookDetailPageProps) {
  const { fn } = await params;
  const entry = defaultCatalog.playbookEntry(fn);
  if (!entry) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
        <Link
          href="/playbook"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Semua Playbook
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[var(--color-primary)]/12 px-2.5 py-0.5 font-bold text-[var(--color-primary)]">
            {entry.category}
          </span>
          <span className="tabular-cell rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 font-semibold">
            Tier {entry.tier}
          </span>
        </div>
        <h1 className="tabular-cell mt-2 text-2xl font-bold">{entry.name}</h1>
        <pre className="tabular-cell mt-2 overflow-x-auto rounded-lg bg-[var(--color-muted)] px-3 py-2 text-xs font-semibold text-[var(--color-primary)]">
          {entry.syntax}
        </pre>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-foreground)]">
          <RichInlineText text={defaultCatalog.copy(entry.summaryId)} />
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-sheet-surface)] p-3 text-xs">
            <div className="mb-1 flex items-center gap-1 font-bold text-[var(--color-primary)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Kapan Digunakan
            </div>
            <p className="text-[var(--color-muted-foreground)]">
              <RichInlineText text={defaultCatalog.copy(entry.whyUseThisId)} />
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-warning)]/35 bg-[var(--color-warning)]/8 p-3 text-xs">
            <div className="mb-1 flex items-center gap-1 font-bold text-[var(--color-warning)]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Waspadai Jebakan
            </div>
            <p className="text-[var(--color-foreground)]">
              <RichInlineText text={defaultCatalog.copy(entry.pitfallId)} />
            </p>
          </div>
        </div>
      </div>

      <PlaybookSandbox entry={entry} />
    </main>
  );
}
