# VEH_06 — Ride low steps

Milestone: A3
Depends on: VEH_05
Priority: required
Owner: claude
Writes: src/vehicles/bicycle.ts, src/vehicles/README.md, tests/bicycle.test.mjs, tests/env_87.test.mjs, tests/veh_05.test.mjs, tests/veh_06.test.mjs, tasks/evidence/VEH_06
Blocked by: none

## Outcome

Rodrigo rode into the steps of the passage behind the Cathedral, and the bicycle stopped. They are two groups of three steps, 10 cm high and 52 cm deep. VEH_05 stops the bicycle at any flight. Low and deep steps must be ridden, up and down.

## Acceptance

- [x] The bicycle gets up and down the steps of the passage from a standstill, at cruise and at a sprint, straight and at an angle, across their whole width.
- [x] The rider and the camera do not jump. Steep flights, such as those of the Cathedral, still stop it.
- [x] Ridden in the game with real keys. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Ridden with real keys up and down the passage on both renderers, and simulated over the whole map. [Evidence](../evidence/VEH_06/README.md). Changed tests: 364 passed. Smoke test: 3 passed. The full suite is owed before the next push. Phones were not measured.
