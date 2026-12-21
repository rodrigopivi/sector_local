# CORE_16 — Smooth the switch from tour to walking

Milestone: A3
Depends on: CORE_15
Priority: required
Owner: codex
Writes: src/main.ts, src/lighting.ts, src/walk.ts, src/protagonist.ts, src/renderer.ts, tests/walkStart.test.mjs, tasks/evidence/CORE_16
Blocked by: none

## Outcome

Reduce first Caminar latency without changing the initial view, character or input.

## Acceptance

- [x] Compare first and repeat switches, direct play and both renderers.
- [x] Check readiness, movement, visibility and return to the tour.
- [x] Record timing limitations and run build and tests.

## Evidence and handoff

2026-12-20 • 8142547 • [Report](../evidence/CORE_16/README.md). First settled Caminar peak gaps fell from 111 to 41 ms on WebGL 2 and 77 to 41 ms on WebGPU. Early WebGPU activation still reached 250 ms and direct WebGL startup was slower. Build passed, 536/537 in parallel, bicycle tests 3/3 in isolation. Headless only.
