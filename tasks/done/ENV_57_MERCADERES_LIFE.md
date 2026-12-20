# ENV_57 — Furnish Mercaderes and populate the walk

Milestone: A3
Depends on: ENV_56
Priority: required
Owner: codex
Writes: src/mercaderes/route.ts, src/mercaderes/life.ts, src/mercaderes/furniture.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/main.ts, tests/mercaderesLife.test.mjs, tasks/evidence/ENV_57
Blocked by: none

## Outcome

Add original street dressing, light pools, pedestrians and pauses using shared assets. Follow the [Mercaderes plan](../MERCADERES.md).

## Acceptance

- [x] Keep walking strips and cycle line clear. Test group passing and shop queues.
- [x] Verify seated transitions and foot contact on slopes and near planters.
- [x] Compare rain and dusk with dry daylight and profile first entry.

## Evidence and handoff

2026-12-19 • 0deb46d • [Review and timing traces](../evidence/ENV_57/README.md). Four blocks, 36 residents, eight benches, eight lamps and 20 planters. Production build and npm test 536/536. WebGPU and WebGL 2 headless. Cold entry up to 116.7 ms and GL reversal up to 250 ms remain flagged for QA_22 after QA_21. No phone measurements.
