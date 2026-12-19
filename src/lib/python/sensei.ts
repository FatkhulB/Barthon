import { gradeD1Equivalence } from "./grader/d1-equivalence";
import { scanPythonStructure, type PythonStructuralScan } from "./sensei-scan";
import type {
  AntiSpoilerContext,
  AntiSpoilerResult,
  GradingSpec,
  SocraticHintInput,
  SocraticHintOutput,
} from "./types";

function inferFocus(spec: GradingSpec, scan: PythonStructuralScan): string {
  if (scan.usesPandas) return "pandas";
  if (scan.usesNumpy) return "numpy";
  if (scan.hasTryExcept) return "error_handling";
  if (scan.hasComprehension) return "comprehension";
  if (scan.hasDef || spec.checkTarget.kind === "callable") return "function";
  if (scan.hasLoop) return "iteration";
  if (scan.hasBranch) return "branching";
  return "expression";
}

function buildStage1Hint(input: SocraticHintInput, refScan: PythonStructuralScan): SocraticHintOutput {
  const diags = input.report?.diagnostics ?? [];
  const findDiag = (code: string) => diags.find((d) => d.code === code);

  const syntax = findDiag("D1_SYNTAX_ERROR");
  if (syntax) {
    return {
      stage: 1,
      hintCode: "SENSEI_S1_SYNTAX",
      params: {
        lineno: String(syntax.params.lineno ?? 0),
        colOffset: String(syntax.params.colOffset ?? 0),
      },
    };
  }

  if (findDiag("D2_ONLY_CONSTANTS_HARDCODE") || findDiag("D2_MISSING_DATASET_REF")) {
    return { stage: 1, hintCode: "SENSEI_S1_ANTI_HARDCODE", params: {} };
  }

  const hiddenSeedDiag = findDiag("D1_HIDDEN_SEED_FAILED");
  if (findDiag("D4_NAN_EQUALITY") || hiddenSeedDiag?.params.seedKind === "none_nan") {
    return { stage: 1, hintCode: "SENSEI_S1_NONE_NAN", params: {} };
  }
  if (findDiag("D4_EQ_NONE")) return { stage: 1, hintCode: "SENSEI_S1_IS_NONE", params: {} };
  if (findDiag("D4_MUTABLE_DEFAULT")) return { stage: 1, hintCode: "SENSEI_S1_MUTABLE_DEFAULT", params: {} };
  if (findDiag("D4_BARE_EXCEPT")) return { stage: 1, hintCode: "SENSEI_S1_SPECIFIC_EXCEPT", params: {} };

  const shadow = findDiag("D4_SHADOWED_BUILTIN");
  if (shadow) {
    return {
      stage: 1,
      hintCode: "SENSEI_S1_SHADOWED_BUILTIN",
      params: { name: String(shadow.params.name ?? "") },
    };
  }
  if (findDiag("D4_RANGE_LEN")) return { stage: 1, hintCode: "SENSEI_S1_ENUMERATE", params: {} };
  if (findDiag("D4_DEEP_IF")) return { stage: 1, hintCode: "SENSEI_S1_FLAT_CONDITIONS", params: {} };
  if (findDiag("D3_INPUT_MUTATED")) return { stage: 1, hintCode: "SENSEI_S1_PRESERVE_INPUTS", params: {} };
  if (findDiag("D3_FANOUT_NOT_INVARIANT") || hiddenSeedDiag?.params.seedKind === "fanout") {
    return { stage: 1, hintCode: "SENSEI_S1_FANOUT", params: {} };
  }
  if (findDiag("D3_ORDER_NOT_INVARIANT") || findDiag("D1_ORDER_MISMATCH")) {
    return { stage: 1, hintCode: "SENSEI_S1_DETERMINISTIC_ORDER", params: {} };
  }
  if (
    findDiag("D5_FORBID_ITERROWS") ||
    findDiag("D5_COMPLEXITY_GROWTH_EXCEEDED") ||
    findDiag("D5_OP_BUDGET_EXCEEDED")
  ) {
    return { stage: 1, hintCode: "SENSEI_S1_COMPLEXITY_VECTORIZE", params: {} };
  }

  const missingConstruct = findDiag("D2_MISSING_REQUIRED_CONSTRUCT");
  if (missingConstruct) {
    return {
      stage: 1,
      hintCode: "SENSEI_S1_MISSING_CONSTRUCT",
      params: { construct: String(missingConstruct.params.construct ?? "") },
    };
  }

  if (
    findDiag("D1_DATAFRAME_COLUMN_MISMATCH") ||
    findDiag("D1_DATAFRAME_COLUMN_COUNT_MISMATCH") ||
    findDiag("D1_DATAFRAME_ROW_COUNT_MISMATCH")
  ) {
    return { stage: 1, hintCode: "SENSEI_S1_DATAFRAME_SHAPE", params: {} };
  }

  if (input.code.trim().length === 0) {
    return { stage: 1, hintCode: "SENSEI_S1_EMPTY_START", params: { focus: inferFocus(input.spec, refScan) } };
  }

  return { stage: 1, hintCode: "SENSEI_S1_CHECK_LOGIC", params: { focus: inferFocus(input.spec, refScan) } };
}

function buildStage2Hint(input: SocraticHintInput, refScan: PythonStructuralScan): SocraticHintOutput {
  const userScan = scanPythonStructure(input.code);
  const userConstructs = new Set(userScan.constructs);
  const userMethods = new Set(userScan.methods);

  return {
    stage: 2,
    hintCode: "SENSEI_S2_STRUCTURE_AND_METHODS",
    params: {
      constructs: refScan.constructs.join(", ") || "expression",
      methods: refScan.methods.join(", ") || "NONE",
      missingConstructs: refScan.constructs.filter((c) => !userConstructs.has(c)).join(", ") || "NONE",
      missingMethods: refScan.methods.filter((m) => !userMethods.has(m)).join(", ") || "NONE",
    },
  };
}

function buildStage3Template(spec: GradingSpec, refScan: PythonStructuralScan): string {
  const lines: string[] = [];
  const isFn = refScan.hasDef || spec.checkTarget.kind === "callable";
  const indent = isFn ? "    " : "";

  if (isFn) lines.push("def ❬nama_fungsi❭(❬parameter❭):");

  if (refScan.usesPandas) {
    if (refScan.usesMerge) {
      lines.push(`${indent}❬pra_agregasi❭ = ❬tabel_kanan❭.groupby(❬kolom_kunci❭, as_index=False)[❬kolom_nilai❭].❬agregasi❭()`);
      lines.push(`${indent}❬hasil_df❭ = ❬tabel_kiri❭.merge(❬pra_agregasi❭, on=❬kolom_kunci❭, how=❬jenis_join❭)`);
    } else if (refScan.usesPivot) {
      lines.push(`${indent}❬hasil_df❭ = ❬tabel_sumber❭.pivot_table(index=❬kolom_baris❭, columns=❬kolom_kolom❭, values=❬kolom_nilai❭, aggfunc=❬agregasi❭)`);
    } else if (refScan.usesGroupby) {
      lines.push(`${indent}❬hasil_df❭ = ❬tabel_sumber❭.groupby(❬kolom_grup❭, as_index=False)[❬kolom_nilai❭].❬agregasi❭()`);
    } else {
      lines.push(`${indent}❬hasil_df❭ = ❬tabel_sumber❭[❬kondisi_filter❭].copy()`);
    }
    if (refScan.usesSort) {
      lines.push(`${indent}❬hasil_df❭ = ❬hasil_df❭.sort_values(❬kolom_urut❭, ascending=❬arah_urut❭)`);
    }
  } else if (refScan.hasTryExcept) {
    lines.push(`${indent}try:\n${indent}    ❬logika_utama❭\n${indent}except ❬TipeErrorSpesifik❭:\n${indent}    ❬nilai_cadangan❭`);
  } else if (refScan.hasComprehension) {
    const cond = refScan.usesFilter ? " if ❬kondisi_saring❭" : "";
    const expr = refScan.methods.includes("sum")
      ? `sum(❬ekspresi_nilai❭ for ❬item❭ in ❬koleksi❭${cond})`
      : `[❬ekspresi_nilai❭ for ❬item❭ in ❬koleksi❭${cond}]`;
    lines.push(isFn ? `${indent}return ${expr}` : `❬variabel_hasil❭ = ${expr}`);
    return lines.join("\n");
  } else if (refScan.hasLoop) {
    lines.push(`${indent}❬akumulator❭ = ❬nilai_awal❭\n${indent}for ❬item❭ in ❬koleksi❭:`);
    lines.push(
      refScan.hasBranch
        ? `${indent}    if ❬kondisi❭:\n${indent}        ❬perbarui_akumulator❭`
        : `${indent}    ❬perbarui_akumulator❭`,
    );
  } else if (refScan.hasBranch) {
    lines.push(`${indent}if ❬kondisi_utama❭:\n${indent}    ❬cabang_benar❭\n${indent}else:\n${indent}    ❬cabang_lain❭`);
  } else {
    lines.push(`${indent}❬hasil_ekspresi❭ = ❬transformasi_data❭`);
  }

  if (isFn && !lines[lines.length - 1].includes("return ")) {
    lines.push(`${indent}return ❬nilai_kembali❭`);
  }
  return lines.join("\n");
}

/**
 * Generates deterministic, prose-free Socratic hints (Stages 1-3) without leaking literals or reference identifiers.
 */
export function socraticHint(input: SocraticHintInput): SocraticHintOutput {
  const refScan = scanPythonStructure(input.spec.referenceCode, input.spec);
  if (input.stage === 1) return buildStage1Hint(input, refScan);
  if (input.stage === 2) return buildStage2Hint(input, refScan);

  return {
    stage: 3,
    hintCode: "SENSEI_S3_SKELETON_TEMPLATE",
    params: {
      template: buildStage3Template(input.spec, refScan),
      constructs: refScan.constructs.join(", ") || "expression",
    },
  };
}

function dedentBlock(raw: string): string {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const indents = lines
    .filter((l) => l.trim().length > 0)
    .map((l) => /^[ \t]*/.exec(l)?.[0].length ?? 0);
  const minIndent = indents.length > 0 ? Math.min(...indents) : 0;
  return lines
    .map((l) => l.slice(minIndent))
    .join("\n")
    .trim();
}

function addCandidate(list: string[], seen: Set<string>, raw: string): void {
  const trimmed = dedentBlock(raw);
  if (trimmed.length === 0 || seen.has(trimmed)) return;
  seen.add(trimmed);
  list.push(trimmed);
}

function looksLikePythonSnippet(text: string): boolean {
  if (/^(?:def|class|import|from|for|while|if|try|return|print)\b/.test(text)) return true;
  if (/^[A-Za-z_][A-Za-z0-9_]*\s*=[^=]/.test(text)) return true;
  if (/\bfor\b.+\bin\b/.test(text)) return true;
  return /[A-Za-z_][A-Za-z0-9_]*\s*\([^)]*\)/.test(text) && text.length >= 6;
}

/**
 * Extracts Python code candidates from fenced blocks, inline code spans, and raw Python lines in prose.
 */
export function extractPythonCandidates(text: string): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();
  let masked = text;

  const fenceRe = /```(?:[A-Za-z0-9_-]*[ \t]*\n|[ \t]*)([\s\S]*?)```/g;
  masked = masked.replace(fenceRe, (full, body: string) => {
    addCandidate(candidates, seen, body);
    return " ".repeat(full.length);
  });

  const inlineRe = /`([^`\n]+)`/g;
  masked = masked.replace(inlineRe, (full, body: string) => {
    const trimmed = body.trim();
    if (trimmed.length > 0 && looksLikePythonSnippet(trimmed)) {
      addCandidate(candidates, seen, trimmed);
    }
    return " ".repeat(full.length);
  });

  const blockBuf: string[] = [];
  const flushBlock = () => {
    if (blockBuf.length > 0) {
      addCandidate(candidates, seen, blockBuf.join("\n"));
      blockBuf.length = 0;
    }
  };

  for (const line of masked.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushBlock();
      continue;
    }
    if (looksLikePythonSnippet(trimmed) || (/^[ \t]{2,}/.test(line) && blockBuf.length > 0)) {
      blockBuf.push(line);
    } else {
      flushBlock();
    }
  }
  flushBlock();
  return candidates;
}

/**
 * Verifies that Sensei/LLM output does not leak any Python code snippet that passes Grader D1.
 */
export async function validateAntiSpoiler(
  spec: GradingSpec,
  candidateText: string,
  ctx: AntiSpoilerContext,
): Promise<AntiSpoilerResult> {
  const candidates = extractPythonCandidates(candidateText);
  if (candidates.length === 0) return { leaked: false };

  for (const candidate of candidates) {
    if (candidate.includes("❬") || candidate.includes("❭")) {
      continue;
    }

    const analysis = await ctx.engine.analyze(candidate);
    if (!analysis.allowed || analysis.shape.parseFailed) continue;

    const d1 = await gradeD1Equivalence({
      spec,
      code: candidate,
      engine: ctx.engine,
      dataset: ctx.dataset,
      seed: ctx.seed,
    });
    if (d1.passed) return { leaked: true };

    if (
      spec.checkTarget.kind === "variable" &&
      !candidate.includes("\n") &&
      !/^[A-Za-z_][A-Za-z0-9_]*\s*=[^=]/.test(candidate)
    ) {
      const wrapped = `${spec.checkTarget.name} = ${candidate}`;
      const wrapAnalysis = await ctx.engine.analyze(wrapped);
      if (wrapAnalysis.allowed && !wrapAnalysis.shape.parseFailed) {
        const wrapD1 = await gradeD1Equivalence({
          spec,
          code: wrapped,
          engine: ctx.engine,
          dataset: ctx.dataset,
          seed: ctx.seed,
        });
        if (wrapD1.passed) return { leaked: true };
      }
    }
  }

  return { leaked: false };
}
