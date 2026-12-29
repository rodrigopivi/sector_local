# VEH_05 — Ride over every sidewalk

Milestone: A3
Depends on: VEH_04
Priority: required
Owner: unassigned
Writes: src/vehicles/bicycle.ts, src/vehicles/README.md, tests/bicycle.test.mjs, tests/riding.integration.test.mjs, tests/veh_05.test.mjs, tasks/evidence/VEH_05
Blocked by: none

## Outcome

On 29 December 2026 Rodrigo found that the bicycle sometimes cannot get over the edge of a sidewalk. They want it to get over every sidewalk. A kerb stops any bicycle faster than 2.5 m/s, and an edge higher than 12.5 cm counts as a flight of steps.

## Acceptance

- [ ] On the whole map, the bicycle gets up and down every sidewalk edge that has room on both sides, straight and at an angle, from a standstill, at cruise and at a sprint.
- [ ] It loses little speed, and the rider and the camera do not jump.
- [ ] Flights of steps and walls still stop it, also where a flight begins like a kerb.
- [ ] Ridden in the game with real input. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pending
