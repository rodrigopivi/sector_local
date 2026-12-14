# ENV_20 — Refine the garden edges and palms

Milestone: A2P
Depends on: QA_11, ENV_19
Priority: required
Owner: codex
Writes: src/gardens.ts, src/gardenLayout.ts, tests/gardens.test.mjs, tools/check-streets.mjs, tasks/evidence/ENV_20
Blocked by: none

## Outcome

Address QA_11 item five. At walking height soften the lawn boundary and vary the palm crowns while preserving paths, planting positions and sightlines.

## Acceptance

- [x] Review Jardines against photo 48, then compare matched views on both renderers.
- [x] Inspect dry and wet night movement through the central reflection. Record remaining defects.
- [x] Verify stable planting, run tests and record transfer, draw and frame costs for ART_03.

## Evidence and handoff

14 December 2026 · Integrated b320677 in 896f3cb. [Garden comparisons](../evidence/ENV_20/index.html) and [photographic review and costs](../evidence/ENV_20/README.md).

npm test passed 35 tests. The merged tree matched the tested branch. All six tests passed again with node --test tests/gardens.test.mjs. Both runs of node tools/check-streets.mjs --garden completed on WebGPU and WebGL 2. Verified all 44 gallery images. No extra draws and 538 more bytes at canvas readiness. ART_03 should measure the integrated startup with QA_10 and check mobile cost. Four approach samples leave continuous motion for QA_03.
