# CORE_08 — Run on portal stairs

Milestone: A3
Depends on: ENV_23
Priority: required
Owner: iris
Writes: src/traversal.ts, src/protagonist.ts, tests/portalStairs.test.mjs, tasks/evidence/CORE_08
Blocked by: none

## Outcome

Let Shift and the outer joystick ring run up and down the three portal stairs to the second floor and roofs. Today a sprint slows to 1.28 m/s on a flight, so the climb still reads as a walk. Keep the 0.78 m/s walk, the flat speeds, collisions, floor selection and the camera clearance from ENV_23 unchanged. Running legs take two treads per step without passing through a tread. Animation polish for all terrain remains with ANIM_06.

## Acceptance

- [ ] Run up and down a full flight at 30 and 60 Hz with continuous height, camera and hips, soles on or above the treads and alternating contacts.
- [ ] Recheck walking, the stair entry and exit, stopping on a flight and both renderers against the ENV_23 views.

## Evidence and handoff

Pending
