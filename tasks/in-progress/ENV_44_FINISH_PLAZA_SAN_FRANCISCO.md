# ENV_44 — Bring Plaza San Francisco to the main plaza's finish

Milestone: A3
Depends on: ENV_42
Priority: required
Owner: iris
Writes: src/gardens.ts, src/plaza.ts, src/sanFrancisco/park.ts, src/sanFrancisco/contracts.ts, src/sanFrancisco/walkers.ts, tests/sanFranciscoPark.test.mjs, tests/gardens.test.mjs, tests/sanFranciscoWalkers.test.mjs, tests/pedestrians.test.mjs, tests/sanFranciscoIntegration.test.mjs, tests/sharedPlaza.test.mjs, tasks/evidence/ENV_44
Blocked by: none

## Outcome

The user and reviewers found Plaza San Francisco far less photorealistic than the main plaza (18 December 2026). The garden is built from flat-coloured boxes, spheres and cylinders, while the main plaza uses textured turf, leaf-textured hedges and roses, bark-textured trees, palms and detailed iron furniture.

Reuse the main plaza's garden kit in the San Francisco park:
- textured turf beds with stone kerbs, clipped hedges, roses and low iron hoop fences, as in the user's garden photographs;
- the main plaza's iron benches and three-lantern lamps;
- larger and more varied mature trees, with palms;
- a moulded stone basin with water;
- a bronze San Francisco figure with raised arms on a moulded stone pedestal.

Keep the park paths, seats, lights, colliders and resident routes valid.

## Acceptance

- [ ] Matched views of the park, basin and monument against the main plaza and the user's photographs, on both renderers in daylight and at night, show comparable materials and detail.
- [ ] Seats, lamps, colliders, paths, residents and the stroller circuit stay valid. Draws, triangles, bytes and frame cost are recorded.

## Evidence and handoff

Pending

Record the tested commit, checks, comparisons, remaining estimates and handoff in `tasks/evidence/ENV_44/README.md`.
