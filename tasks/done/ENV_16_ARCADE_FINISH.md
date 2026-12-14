# ENV_16 — Refine arcade stone and shopfronts

Milestone: A2P
Depends on: QA_11, ENV_10
Priority: required
Owner: codex
Writes: src/portales.ts, src/arcadeFinish.ts, tests/arcade.test.mjs, tools/check-streets.mjs, tasks/evidence/ENV_16
Blocked by: none

## Outcome

Improve separation between the upper gallery, street piers and shops using photos 10, 20, 21, 24 and 37.

## Acceptance

- [x] Inspect a single bay first. Preserve open routes, adjustable bay counts and lanterns.
- [x] Check stone wear, shadow detail and repetition at dawn and afternoon and during a slow pan.
- [x] Compare on both renderers, record bytes and frame cost and run the suite.

## Evidence and handoff

14 December 2026 · [Gallery](../evidence/ENV_16/index.html) and [single-bay study, review and costs](../evidence/ENV_16/README.md).

All 22 tests passed with `npm test`. Verified 30 matched pairs from `node tools/check-streets.mjs --arcade`. The merged tree matches the tested branch and passed both arcade and architecture tests. Draw counts stayed unchanged. Shop details remain provisional. ART_03 retains physical profiling and QA_03 retains final approval.
