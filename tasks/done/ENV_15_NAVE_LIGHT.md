# ENV_15 — Refine nave reflections and sanctuary shadows

Milestone: A2P
Depends on: QA_11, ENV_13
Priority: required
Owner: codex
Writes: src/nave.ts, src/naveMaterials.ts, src/tour.ts, tools/check-streets.mjs, tests/nave.test.mjs, tasks/evidence/ENV_15
Blocked by: none

## Outcome

Resolve the second QA_11 correction using local photos 616, 62 and 54.

## Acceptance

- [x] Break up the central highlight and check parallax on an offset aisle walk.
- [x] Review capital and sanctuary shadows obliquely. Keep all three organ crowns and the blank seal mount.
- [x] Compare both renderers, log transferred bytes and frame cost and run the suite.

## Evidence and handoff

14 December 2026 · [Gallery](../evidence/ENV_15/index.html) and [review and costs](../evidence/ENV_15/README.md).

All 21 tests passed with `npm test`. Verified 20 matched pairs from `node tools/check-streets.mjs --nave` on both backends. The merged tree matches the tested branch and passed the nave test. Draw counts stayed unchanged. Fixture reflections are approximate and shadows are baked. ART_03 retains hardware profiling and QA_03 retains visual approval.
