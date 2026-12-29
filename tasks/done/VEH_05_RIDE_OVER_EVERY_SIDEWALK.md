# VEH_05 — Ride over every sidewalk

Milestone: A3
Depends on: VEH_04
Priority: required
Owner: claude
Writes: src/vehicles/bicycle.ts, src/vehicles/README.md, src/vehicles/types.ts, tests/bicycle.test.mjs, tests/veh_05.test.mjs, tests/env_59.test.mjs, tasks/evidence/VEH_05
Blocked by: none

## Outcome

On 29 December 2026 Rodrigo found that the bicycle sometimes cannot get over the edge of a sidewalk. They want it to get over every sidewalk. A kerb stops any bicycle faster than 2.5 m/s, and an edge higher than 12.5 cm counts as a flight of steps.

## Acceptance

- [x] On the whole map, the bicycle gets up and down every sidewalk edge that has room on both sides, straight and at an angle, from a standstill, at cruise and at a sprint.
- [x] It loses little speed, and the rider and the camera do not jump.
- [x] Flights of steps and walls still stop it, also where a flight begins like a kerb.
- [x] Ridden in the game with real input. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

All 3,833 sidewalk edges with room were ridden over in a simulation, 62,559 rides: 45,436 stopped before, 751 now. Those are at 78 places on the climbs from La Marina, where the sidewalk is a staircase. Garden beds stay closed. [Evidence](../evidence/VEH_05/README.md).

Ridden in the game with real keys on both renderers. Changed tests: 336 passed, 1 skipped. Smoke test passed. The full suite is owed before the next push. Phones were not measured.
