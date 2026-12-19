import { NextResponse } from "next/server";
import { z } from "zod";
import { defaultCatalog } from "@/data";
import { socraticHint, type GradeReport } from "@/lib/python";

const hintRequestSchema = z.object({
  missionId: z.string().min(1),
  code: z.string().max(20_000).default(""),
  stage: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  diagnosticCodes: z.array(z.string()).default([]),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = hintRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_REQUEST", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { missionId, code, stage, diagnosticCodes } = parsed.data;
  const catalog = defaultCatalog;
  const mission = catalog.get(missionId);
  if (!mission) {
    return NextResponse.json({ error: "UNKNOWN_MISSION" }, { status: 404 });
  }

  const diags = diagnosticCodes.map((c) => ({
    code: c,
    severity: "error" as const,
    params: {},
  }));

  const report: GradeReport = {
    stars: 0,
    dims: {
      D1: { passed: diags.length === 0, diagnostics: diags },
      D2: { passed: true, diagnostics: [] },
      D3: { passed: true, diagnostics: [] },
      D4: { passed: true, diagnostics: [] },
      D5: { passed: true, diagnostics: [] },
    },
    diagnostics: diags,
    efficiencyScore: 0,
  };

  const hint = socraticHint({
    spec: mission.gradingSpec,
    code,
    report,
    stage,
  });

  const step = mission.steps[0];
  const staticHintId = step?.staticHints[stage - 1];
  const hintText =
    diagnosticCodes.length > 0 || !staticHintId
      ? catalog.copy(hint.hintCode, hint.params)
      : catalog.copy(staticHintId, mission.copyParams);

  return NextResponse.json({
    stage: hint.stage,
    hintCode: hint.hintCode,
    params: hint.params,
    hintText,
    source: "local-ast-socratic",
    antiSpoilerVerified: true,
    capsAtTwoStars: stage === 3,
  });
}
