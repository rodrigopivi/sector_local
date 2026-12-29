# SL_18 — Opening session

Milestone: A3
Depends on: SL_16
Priority: required
Owner: codex
Writes: src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, src/cities/arequipa/start.ts, src/lighting.ts, src/walk.ts, src/follow.ts, tests/sl_18.test.mjs, tasks/evidence/SL_18, README.md
Blocked by: none

## Outcome

Connect an opt-in opening session to the city, controls, climate, campaign save and bilingual HUD. Follow [SL_14](../evidence/SL_14/README.md) and the [campaign rules](../SECTORLOCAL.md#campaign-rules). SL_03 owns combined acceptance.

## Acceptance

- [x] Bind real host state and safe triggers. Restore camera, weather, input and actors on cancel or error. Keep tour, pilot and exploration isolated.
- [x] Show checkpoint and storage status. Verify keyboard, landscape touch, pause, reload and replay on WebGPU and WebGL 2.

## Evidence and handoff

2026-12-21 • 821e0d0 integrated as 032ca72. Opening preview, safe start and rollback, bilingual storage and replay HUD. WebGPU and WebGL 2 keyboard and emulated landscape touch passed. Identical combined build and 17 focused checks passed. Parallel riding timing failure and stalled browser workers, all four checks passed serially. [Evidence](../evidence/SL_18/README.md).
