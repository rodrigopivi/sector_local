# ENV_18 — Expand rain, lift night shadows and block street exits

Milestone: A2P
Depends on: ENV_17, FX_04
Priority: required
Owner: codex
Writes: src/lighting.ts, src/plaza.ts, src/tour.ts, src/barriers.ts, tests/barriers.test.mjs, tools/check-streets.mjs, tasks/evidence/ENV_18
Blocked by: none

## Outcome

Keep optional rain available from afternoon through night, improve night visibility and close the corner streets with road barriers.

## Acceptance

- [x] Rain toggles in Tarde, Ocaso, Erupción and Noche. Amanecer clears it.
- [x] Check dry and rainy night lighting on both renderers.
- [x] Place physical road barriers at all four corners and test movement limits while preserving the covered walks and Cathedral.
- [x] Record costs, limits and test results.

## Evidence and handoff

14 December 2026 · [Gallery](../evidence/ENV_18/index.html) and [measurements](../evidence/ENV_18/README.md).

All 25 tests passed with `npm test`. Verified WebGPU and WebGL 2 using `node tools/check-streets.mjs --weather`, including persistence and dawn reset. Checked 44 unique gallery frames and interrupted loading at a phone viewport. The merged tree matches the tested branch and passed the rain and barrier tests. CORE_03 must connect the shared exit footprints to free traversal. ART_03 retains hardware profiling.
