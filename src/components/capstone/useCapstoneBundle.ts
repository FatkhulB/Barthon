"use client";

import { useCallback } from "react";
import type { CapstoneSpec } from "@/lib/catalog";
import {
  exportJupyterNotebook,
  exportPythonScript,
  getBrowserEngine,
  importPythonOrNotebook,
  type NotebookProject,
} from "@/lib/python";

export function useCapstoneBundle(capstone: CapstoneSpec, title: string) {
  const buildProject = useCallback(
    (codes: Record<string, string>): NotebookProject => ({
      title,
      cells: capstone.tasks.map((task) => ({
        kind: "code" as const,
        source: codes[task.id] ?? task.starterCode,
      })),
      metadata: {
        capstoneSlug: capstone.slug,
        languageVersion: "3.13",
      },
    }),
    [capstone, title],
  );

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPy = useCallback(
    (codes: Record<string, string>) => {
      const text = exportPythonScript(buildProject(codes));
      downloadBlob(text, `${capstone.slug}.py`, "text/x-python");
    },
    [buildProject, capstone.slug],
  );

  const exportIpynb = useCallback(
    (codes: Record<string, string>) => {
      const text = exportJupyterNotebook(buildProject(codes));
      downloadBlob(text, `${capstone.slug}.ipynb`, "application/x-ipynb+json");
    },
    [buildProject, capstone.slug],
  );

  const importFile = useCallback(async (file: File) => {
    const rawText = await file.text();
    const engine = await getBrowserEngine();
    return importPythonOrNotebook(rawText, file.name, engine);
  }, []);

  return { exportPy, exportIpynb, importFile };
}
