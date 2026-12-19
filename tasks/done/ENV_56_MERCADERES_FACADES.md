# ENV_56 — Build distinct Mercaderes façades

Milestone: A3
Depends on: ENV_55
Priority: required
Owner: codex
Writes: src/mercaderes/build.ts, src/mercaderes/frontages.ts, tests/mercaderesFrontages.test.mjs, tasks/evidence/ENV_56, src/streetFacade.ts
Blocked by: none

## Outcome

Replace provisional lots with block-specific shopfronts and landmarks using shared materials. Follow the [Mercaderes plan](../MERCADERES.md).

## Acceptance

- [x] Inspect each side against the catalogue and record unresolved placements.
- [x] Verify actor-scale doors, recessed thresholds, balcony returns and level stepped bases.
- [x] Compare day and night close-ups and long views. Check overlaps, draw calls and bytes.
- [x] Verify bank and clock locations and record block-four coverage gaps before locking details. Keep unsupported placements adjustable.

## Evidence and handoff

2026-12-19 • 952f780 • [Review](../evidence/ENV_56/README.md). Eight faces, bank and clock, Piérola wrap, street-level ray and doorway checks. Exact placement and block four provisional. Build, 528/528, WebGL 2 and WebGPU headless. One GL rain spike unresolved. Next ENV_57.
