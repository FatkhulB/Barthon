import { MAX_SCRIPT_LENGTH, type PythonEngine } from "./types";

export const MAX_NOTEBOOK_BYTES = 2 * 1024 * 1024;
export const MAX_NOTEBOOK_CELLS = 200;

export type NotebookCellKind = "markdown" | "code";

export interface NotebookCell {
  kind: NotebookCellKind;
  source: string;
}

export interface NotebookProject {
  title: string;
  description?: string;
  cells: NotebookCell[];
  metadata?: {
    capstoneSlug?: string;
    languageVersion?: string;
  };
}

export type ImportNotebookErrorCode =
  | "TOO_LARGE"
  | "CELL_TOO_LARGE"
  | "TOO_MANY_CELLS"
  | "INVALID_NOTEBOOK"
  | "BLOCKED";

export type ImportNotebookResult =
  | {
      ok: true;
      project: NotebookProject;
      cellCount: number;
    }
  | {
      ok: false;
      code: ImportNotebookErrorCode;
      message: string;
    };

function toIpynbSourceLines(text: string): string[] {
  if (text.length === 0) return [];
  const rawLines = text.split("\n");
  return rawLines.map((line, idx) =>
    idx < rawLines.length - 1 ? `${line}\n` : line,
  );
}

function fromIpynbSource(source: unknown): string | null {
  if (typeof source === "string") return source;
  if (Array.isArray(source) && source.every((x) => typeof x === "string")) {
    return source.join("");
  }
  return null;
}

/**
 * Exports a `NotebookProject` as a valid, runnable Python 3 script
 * using `# %%` / `# %% [markdown]` cell delimiters for clean round-tripping.
 */
export function exportPythonScript(project: NotebookProject): string {
  const headerLines = [`# barthon:title=${project.title}`];
  if (project.description) {
    headerLines.push(
      `# barthon:description=${project.description.replace(/\r?\n/g, " ")}`,
    );
  }
  if (project.metadata?.capstoneSlug) {
    headerLines.push(`# barthon:capstone=${project.metadata.capstoneSlug}`);
  }

  const blocks: string[] = [headerLines.join("\n")];

  for (const cell of project.cells) {
    if (cell.kind === "markdown") {
      const mdLines = cell.source
        .split("\n")
        .map((line) => (line.length > 0 ? `# ${line}` : "#"));
      blocks.push(["# %% [markdown]", ...mdLines].join("\n"));
    } else {
      blocks.push(["# %%", cell.source].join("\n"));
    }
  }

  return `${blocks.join("\n\n")}\n`;
}

/**
 * Exports a `NotebookProject` as valid Jupyter `nbformat` v4.5 JSON.
 */
export function exportJupyterNotebook(project: NotebookProject): string {
  const cells = project.cells.map((cell, idx) => {
    const id = `cell-${idx + 1}`;
    const source = toIpynbSourceLines(cell.source);
    if (cell.kind === "markdown") {
      return {
        cell_type: "markdown",
        id,
        metadata: {},
        source,
      };
    }
    return {
      cell_type: "code",
      id,
      execution_count: null,
      metadata: {},
      outputs: [],
      source,
    };
  });

  const payload = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: {
        display_name: "Python 3 (Barthon)",
        language: "python",
        name: "python3",
      },
      language_info: {
        name: "python",
        version: project.metadata?.languageVersion ?? "3.12",
      },
      barthon: {
        title: project.title,
        ...(project.description ? { description: project.description } : {}),
        ...(project.metadata?.capstoneSlug
          ? { capstoneSlug: project.metadata.capstoneSlug }
          : {}),
      },
    },
    cells,
  };

  return JSON.stringify(payload, null, 2);
}

function parsePythonPercentScript(
  rawText: string,
  filename: string,
): NotebookProject {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  let title = filename.replace(/\.(py|ipynb)$/i, "") || "notebook";
  let description: string | undefined;
  let capstoneSlug: string | undefined;

  let lineIdx = 0;
  while (lineIdx < lines.length) {
    const line = lines[lineIdx];
    if (line.startsWith("# barthon:title=")) {
      title = line.slice("# barthon:title=".length).trim() || title;
      lineIdx++;
    } else if (line.startsWith("# barthon:description=")) {
      description =
        line.slice("# barthon:description=".length).trim() || undefined;
      lineIdx++;
    } else if (line.startsWith("# barthon:capstone=")) {
      capstoneSlug =
        line.slice("# barthon:capstone=".length).trim() || undefined;
      lineIdx++;
    } else if (line.trim() === "" && lineIdx > 0) {
      lineIdx++;
      break;
    } else {
      break;
    }
  }

  const cells: NotebookCell[] = [];
  let currentKind: NotebookCellKind | null = null;
  let currentLines: string[] = [];

  const flushCell = () => {
    if (currentKind === null) return;
    while (
      currentLines.length > 0 &&
      currentLines[currentLines.length - 1] === ""
    ) {
      currentLines.pop();
    }
    if (currentKind === "markdown") {
      const unwrapped = currentLines.map((l) => {
        if (l.startsWith("# ")) return l.slice(2);
        if (l === "#") return "";
        return l;
      });
      cells.push({ kind: "markdown", source: unwrapped.join("\n") });
    } else {
      cells.push({ kind: "code", source: currentLines.join("\n") });
    }
    currentLines = [];
  };

  let sawMarker = false;
  for (let i = lineIdx; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (/^#\s*%%(\s*\[markdown\])?\s*$/i.test(trimmed)) {
      sawMarker = true;
      flushCell();
      currentKind = /\[markdown\]/i.test(trimmed) ? "markdown" : "code";
    } else {
      currentLines.push(line);
    }
  }

  if (sawMarker) {
    flushCell();
  } else {
    while (
      currentLines.length > 0 &&
      currentLines[currentLines.length - 1] === ""
    ) {
      currentLines.pop();
    }
    cells.push({ kind: "code", source: currentLines.join("\n") });
  }

  return {
    title,
    ...(description ? { description } : {}),
    cells,
    ...(capstoneSlug ? { metadata: { capstoneSlug } } : {}),
  };
}

function parseJupyterNotebookJson(
  rawText: string,
  filename: string,
): ImportNotebookResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      code: "INVALID_NOTEBOOK",
      message: "INVALID_NOTEBOOK_JSON",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      code: "INVALID_NOTEBOOK",
      message: "INVALID_NOTEBOOK_ROOT",
    };
  }

  const doc = parsed as Record<string, unknown>;
  if (doc.nbformat !== 4 || !Array.isArray(doc.cells)) {
    return {
      ok: false,
      code: "INVALID_NOTEBOOK",
      message: "INVALID_NOTEBOOK_FORMAT",
    };
  }

  if (doc.cells.length > MAX_NOTEBOOK_CELLS) {
    return {
      ok: false,
      code: "TOO_MANY_CELLS",
      message: `TOO_MANY_CELLS:${doc.cells.length}`,
    };
  }

  const cells: NotebookCell[] = [];
  for (const rawCell of doc.cells) {
    if (!rawCell || typeof rawCell !== "object" || Array.isArray(rawCell)) {
      return {
        ok: false,
        code: "INVALID_NOTEBOOK",
        message: "INVALID_CELL",
      };
    }
    const cellObj = rawCell as Record<string, unknown>;
    const cellType = cellObj.cell_type;
    if (cellType !== "markdown" && cellType !== "code" && cellType !== "raw") {
      return {
        ok: false,
        code: "INVALID_NOTEBOOK",
        message: "INVALID_CELL_TYPE",
      };
    }
    const source = fromIpynbSource(cellObj.source);
    if (source === null) {
      return {
        ok: false,
        code: "INVALID_NOTEBOOK",
        message: "INVALID_CELL_SOURCE",
      };
    }
    cells.push({
      kind: cellType === "code" ? "code" : "markdown",
      source,
    });
  }

  const meta =
    doc.metadata &&
    typeof doc.metadata === "object" &&
    !Array.isArray(doc.metadata)
      ? (doc.metadata as Record<string, unknown>)
      : {};
  const barthonMeta =
    meta.barthon &&
    typeof meta.barthon === "object" &&
    !Array.isArray(meta.barthon)
      ? (meta.barthon as Record<string, unknown>)
      : {};

  const fallbackTitle = filename.replace(/\.(ipynb|py)$/i, "") || "notebook";
  const title =
    typeof barthonMeta.title === "string" && barthonMeta.title.trim().length > 0
      ? barthonMeta.title.trim()
      : fallbackTitle;
  const description =
    typeof barthonMeta.description === "string" &&
    barthonMeta.description.trim().length > 0
      ? barthonMeta.description.trim()
      : undefined;
  const capstoneSlug =
    typeof barthonMeta.capstoneSlug === "string" &&
    barthonMeta.capstoneSlug.trim().length > 0
      ? barthonMeta.capstoneSlug.trim()
      : undefined;

  return {
    ok: true,
    cellCount: cells.length,
    project: {
      title,
      ...(description ? { description } : {}),
      cells,
      ...(capstoneSlug ? { metadata: { capstoneSlug } } : {}),
    },
  };
}

/**
 * Validates and imports a `.py` script or `.ipynb` (nbformat v4) JSON bundle,
 * enforcing file size (`<= 2 MB`), cell count (`<= 200`), per-cell script length
 * (`<= MAX_SCRIPT_LENGTH`), schema, and CPython AST security analysis via `engine.analyze()`.
 */
export async function importPythonOrNotebook(
  rawText: string,
  filename: string,
  engine: PythonEngine,
): Promise<ImportNotebookResult> {
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > MAX_NOTEBOOK_BYTES) {
    return {
      ok: false,
      code: "TOO_LARGE",
      message: `TOO_LARGE:${byteLength}`,
    };
  }

  const isNotebook = filename.trim().toLowerCase().endsWith(".ipynb");
  let project: NotebookProject;

  if (isNotebook) {
    const parsed = parseJupyterNotebookJson(rawText, filename);
    if (!parsed.ok) return parsed;
    project = parsed.project;
  } else {
    project = parsePythonPercentScript(rawText, filename);
    if (project.cells.length > MAX_NOTEBOOK_CELLS) {
      return {
        ok: false,
        code: "TOO_MANY_CELLS",
        message: `TOO_MANY_CELLS:${project.cells.length}`,
      };
    }
  }

  for (const cell of project.cells) {
    if (cell.source.length > MAX_SCRIPT_LENGTH) {
      return {
        ok: false,
        code: "CELL_TOO_LARGE",
        message: `CELL_TOO_LARGE:${cell.source.length}`,
      };
    }
    if (cell.kind !== "code") continue;
    const analysis = await engine.analyze(cell.source);
    if (!analysis.allowed) {
      return {
        ok: false,
        code: "BLOCKED",
        message: analysis.reason ?? "BLOCKED",
      };
    }
  }

  return {
    ok: true,
    project,
    cellCount: project.cells.length,
  };
}
