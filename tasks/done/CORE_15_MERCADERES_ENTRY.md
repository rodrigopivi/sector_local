# CORE_15 — Reduce cold Mercaderes entry cost

Milestone: A3
Depends on: CORE_14
Priority: required
Owner: codex
Writes: src/main.ts, src/plaza.ts, src/renderer.ts, src/pedestrians.ts, tests/mercaderesLife.test.mjs, tasks/evidence/CORE_15
Blocked by: none

## Outcome

Profile the remaining abrupt Mercaderes entry stall and reduce it without removing scenery or delaying control.

## Acceptance

- [x] Isolate first entry costs and repeat cold and warm passes.
- [x] Recheck a continuous approach, normal visibility and stable debug overlay geometry.
- [x] Verify the production build, tests and remaining limitations.

## Evidence and handoff

2026-12-19 • 18368bf • [Results](../evidence/CORE_15/README.md). Six cold entries ≤33.3 ms, desktop walk peaked at 16.7 ms entering. Build and sequential tests 537/537. Concurrent npm test 535/537 with cycling timings over budget. Separate tour-to-walk switch still peaks near 150 ms.
