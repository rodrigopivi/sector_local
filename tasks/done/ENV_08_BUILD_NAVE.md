# ENV_08 — Build nave

Milestone: A2
Depends on: ENV_03
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Use the interior gallery to build connected entrances, vaulted nave, pews, altar, choir stalls, candles and organ.

## Acceptance

- [x] Match 616.jpg, 62.jpg and 54.jpg including gilded figures and central pipes.
- [x] Walk a camera from outside to the organ and back without gaps or exposure jumps.

## Evidence and handoff

14 December 2026 · [Reference review, captures and limitations](../evidence/ENV_08/README.md)

Opened all three portals in `src/cathedral.ts`. Built the estimated interior in `src/nave.ts` and wired the guided route through `src/plaza.ts`, `src/main.ts` and `src/tour.ts`. Updated README, `tests/plaza.test.mjs` and `tools/capture.mjs`.

`npm test` passed all 12 tests. `QA_DIR=tasks/evidence/ENV_08 node tools/capture.mjs` matched 68 image pairs on rerun. One earlier Flores comparison varied by one intensity level in five color channels across three pixels. No tolerance added. Production build totals 28,386,319 bytes.

ART_02 follows with time-dependent lighting. Proportions and ornament need field review and surface refinement before final visual approval.
