# ENV_14 — Deepen street views

Milestone: A2P
Depends on: QA_11
Priority: required
Owner: codex
Writes: src/plaza.ts, src/streets.ts, tests/streets.test.mjs, tools/check-streets.mjs, tasks/evidence/ENV_14
Blocked by: none

## Outcome

Replace the blank perimeter with layered, provisional street architecture. Leave names and survey facts unresolved.

## Acceptance

- [x] Recessed openings, corner returns and staggered rooflines give the streets depth.
- [x] Check cross-street clearance, tower silhouettes and the summit.
- [x] Compare San Agustín, Calle Flores, Misti, lateral movement and night on both renderers. Record bytes and frame cost.

## Evidence and handoff

14 December 2026 · [Comparison gallery](../evidence/ENV_14/index.html) and [review and measurements](../evidence/ENV_14/README.md).

All 20 tests passed with `npm test`. Checked 16 pairs from `node tools/check-streets.mjs` across WebGPU and WebGL 2. The merged tree matches the tested branch and passed the street clearance test. Four additional draw calls per sampled view. Corner elevations are provisional. ART_03 retains device profiling and QA_03 retains visual approval.
