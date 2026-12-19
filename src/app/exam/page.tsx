import React from "react";
import { Trophy } from "lucide-react";
import { ExamRunner } from "@/components/exam/ExamRunner";

export default function ExamPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-warning)]/15 px-3 py-1 text-xs font-bold text-[var(--color-warning)]">
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
          Evaluasi Kesiapan Kerja
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Mock Exam</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">
          Uji penguasaan Python Anda tanpa bantuan Sensei pada sekumpulan misi acak deterministik.
        </p>
      </div>
      <ExamRunner />
    </main>
  );
}
