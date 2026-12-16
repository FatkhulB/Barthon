---
name: barthon-bootcamp-pedagogy
description: >-
  Use when authoring Barthon missions (Tiers 0-5, branches, DeepLessonSpec), Clinic cases, Dojo arenas,
  Drill cards, Playbook entries, Capstones, tuning the 5-dimension Grader (D1-D5), the 3-Star rubric,
  Skill Radar, FSRS-Lite, Sensei hints / anti-spoiler validation, or seeded Mock Exams.
---

# Barthon Bootcamp Pedagogy, Grading & Retention

Spec: [`PRD.md §3–§4`, `§6–§7`](../../../PRD.md).

## Grader Dimensions (split under `src/lib/python/grader/`)
| Dim | Check | Gate |
|---|---|---|
| D1 Equivalence | Output / return value / DataFrame equality (`1e-6` float tol, `NaN==NaN`) on visible **and** hidden seeds + `stateChecks` | ★1 |
| D2 AST Structure | Not hardcoded constants; `requiredConstructs` present, `forbiddenConstructs` absent | ★2 |
| D3 Invariance & Non-Mutation | Same result under `shuffle_order`/`fanout` seeds; input arguments/collections preserved when `mustPreserveInputs` | ★2 |
| D4 Pythonic Hygiene | Bare `except:`, mutable defaults `=[]`, `== None`, `x == float('nan')`, `range(len(x))`, builtin shadowing, `if` depth > 3 | ★3 |
| D5 Complexity & Vectorization | Forbids `.iterrows()` on vectorized tasks, scaling/step budget vs reference, no stage-3 hint | ★3 |

## Invariants
1. Zero hearts/energy; unlimited attempts; every error opens Error Anatomy / X-Ray.
2. Every mission has ≥ 1 hidden seed and ≥ 4 curated Branches (`Dasar`, `Variasi`, `Kompleks`, `Mastery`) + deterministic `dynamic(seed)`.
3. Every mission and Playbook entry carries `DeepLessonSpec` (concept, math/logic + variable-to-memory/DataFrame mapping + worked example, syntax & execution trace anatomy, Bad-vs-Pro rationale).
4. **Integrity test is mandatory:** every `referenceCode` scores ★3 under `gradeSubmission`; every `skillWeights` sums to 1.0.
5. Grader returns `{code, params}`; Indonesian prose lives in `src/data/copy/diagnostics.ts`, never in `src/lib/**`.
6. Sensei Stage 3 uses `❬placeholder❭` tokens, never solved literals; any LLM reply whose extracted code passes D1 is discarded.
7. Tutorial mode shows Bari popup + Shadow Text; Challenge/Mock Exam mask spoilers and lock Sensei.
