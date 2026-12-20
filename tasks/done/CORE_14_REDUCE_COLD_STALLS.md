# CORE_14 — Reduce first input and Mercaderes reversal stalls

Milestone: A3
Depends on: QA_22
Priority: required
Owner: codex
Writes: src/ambience.ts, src/main.ts, src/plaza.ts, src/renderer.ts, tests/ambience.test.mjs, tasks/evidence/CORE_14
Blocked by: none

## Outcome

Reduce first movement stalls and investigate cold WebGL reversal on the QA_22 route without changing the street or its appearance.

## Acceptance

- [x] Measure first input before and after. Preserve gesture activation, pause, silent fallback and volume.
- [x] Check WebGL program work on reversal and compare repeated cold and warm runs.
- [x] Verify tests and build. Record device and remaining limits.

## Evidence and handoff

2026-12-19 • 55a9299 • [Performance report](../evidence/CORE_14/README.md). Desktop first movement 116.6 to 16.7 ms. Headless WebGL cold reversal 100–250 to 50–66.7 ms. Instant entry remains about 117 ms. Audio checks passed. npm test 537/537 and build passed. No physical phone test.
