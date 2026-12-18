# ENV_30 — Stabilize building corners and openings

Milestone: A3
Depends on: ENV_29
Priority: required
Owner: codex
Writes: src/arcadeBuilding.ts, src/portales.ts, src/passage.ts, src/streets.ts, src/cathedral.ts, src/walk.ts, tests/facades.test.mjs, tasks/evidence/ENV_30
Blocked by: none

## Outcome

Diagnose moving-camera flashes on corners, doors and windows. Fix verified depth conflicts while preserving architectural detail.

## Acceptance

- [x] Compare moving views on WebGPU and WebGL 2 and record cost and limits.
- [x] Add geometry regression tests and verify the combined build.

## Evidence and handoff

17 December 2026 • d395ddc integrated at cca1e71. Removed duplicate faces and improved walking depth precision. [Motion comparisons and cost](../evidence/ENV_30/README.md) show lower counts in 11 of 12 headless checks. The WebGL 2 arcade close-up stayed roughly flat. Production build and 62 focused checks passed on main. npm test passed 302/305 in parallel. Two browser startup timeouts and one movement assertion cleared on serial rerun of all three files (28/28). No physical device review.
