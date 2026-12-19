# UI_02 — Camera sensitivity and rendering resolution

Milestone: A3
Depends on: INPUT_01
Priority: required
Owner: codex
Writes: src/settings.ts, src/walk.ts, src/main.ts, src/renderer.ts, src/style.css, tests/settings.test.mjs, tasks/evidence/UI_02
Blocked by: none

## Outcome

Provide Spanish pause controls for camera sensitivity and a low, medium or high rendering resolution. Retain default rendering and input until changed.

## Acceptance

- [x] Apply sensitivity to walking orbit with mouse and touch. Apply resolution immediately without resetting the player.
- [x] Persist valid values, tolerate blocked storage, and check phone and desktop layouts and keyboard resume.

## Evidence and handoff

2026-12-18 • 0447d0c • npm test 442/442. Desktop WebGPU and emulated touch WebGL 2 checked pause layout, orbit, buffer size, reload and blocked writes. [Evidence](../evidence/UI_02/README.md). Physical phone performance unmeasured. Localization remains deferred.
