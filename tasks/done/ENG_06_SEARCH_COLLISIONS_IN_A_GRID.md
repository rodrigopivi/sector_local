# ENG_06 — Search collisions in a grid

Milestone: A3
Depends on: ENG_01
Priority: optional
Owner: profiler
Writes: src/engine/spatial, src/traversal.ts, src/pedestrians.ts, src/vehicles/bicycle.ts, src/chili/layout.ts, src/bolivar/net.ts, tests/eng_06.test.mjs, tasks/evidence/ENG_06
Blocked by: none

## Outcome

Compare a simple TypeScript grid or other spatial index against existing collision queries. [ENG_01](../evidence/ENG_01/README.md) names the places: `clearance` in `src/pedestrians.ts` (2.1 ms of every frame), the bicycle (0.6 ms while riding), and at the start `near` in `src/chili/layout.ts` and `on` in `src/bolivar/net.ts` (0.77 s together).

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Replay walking and riding paths in both directions.
- [x] Match blocker IDs, ground and corner behavior within agreed tolerances.
- [x] Reject gains that introduce missed contacts.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested on `a7fa6b6`. [What was made and checks](../evidence/ENG_06/README.md).
