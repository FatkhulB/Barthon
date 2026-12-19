import type { DatasetSpec, LineageGraph, LineageLink, PythonEngine } from "./types";

export const MAX_LINEAGE_SLOTS = 6;

const overflowByLinks = new WeakMap<LineageLink[], number>();

/**
 * Extracts AST def-use and DataFrame column lineage via CPython `ast.parse()`,
 * capped at 6 active colorblind-safe connector slots (`1..6`).
 */
export async function extractLineageGraph(
  engine: PythonEngine,
  code: string,
  dataset: DatasetSpec,
): Promise<LineageGraph> {
  if (!engine.extractAstLineage) {
    return { links: [], totalCount: 0, overflowCount: 0, parseFailed: false };
  }
  const metaJson = JSON.stringify({
    tables: dataset.tables.map((t) => ({
      name: t.name,
      columns: t.columns.map((c) => ({ name: c.name })),
    })),
    variables: dataset.variables.map((v) => ({ name: v.name })),
  });
  const graph = await engine.extractAstLineage(code, metaJson);
  const capped = graph.links.slice(0, MAX_LINEAGE_SLOTS);
  const overflow = Math.max(0, graph.totalCount - MAX_LINEAGE_SLOTS);
  overflowByLinks.set(capped, overflow);
  return {
    links: capped,
    totalCount: graph.totalCount,
    overflowCount: overflow,
    parseFailed: graph.parseFailed,
  };
}

/**
 * Returns up to 6 active lineage links (`slot: 1..6`); use `lineageOverflow(links)`
 * to read how many additional links exceeded the 6-slot cap.
 */
export async function extractLineage(
  engine: PythonEngine,
  code: string,
  dataset: DatasetSpec,
): Promise<LineageLink[]> {
  const graph = await extractLineageGraph(engine, code, dataset);
  return graph.links;
}

/**
 * Returns the number of lineage links beyond `maxSlots` (default 6).
 */
export function lineageOverflow(
  linksOrGraph: LineageLink[] | LineageGraph,
  maxSlots = MAX_LINEAGE_SLOTS,
): number {
  if (!Array.isArray(linksOrGraph)) {
    return Math.max(0, linksOrGraph.totalCount - maxSlots);
  }
  const recorded = overflowByLinks.get(linksOrGraph);
  if (recorded !== undefined && maxSlots === MAX_LINEAGE_SLOTS) {
    return recorded;
  }
  return Math.max(0, linksOrGraph.length - maxSlots);
}
