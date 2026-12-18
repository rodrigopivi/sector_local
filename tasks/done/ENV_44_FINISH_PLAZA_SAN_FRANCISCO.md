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

- [x] Matched views of the park, basin and monument against the main plaza and the user's photographs, on both renderers in daylight and at night, show comparable materials and detail.
- [x] Seats, lamps, colliders, paths, residents and the stroller circuit stay valid. Draws, triangles, bytes and frame cost are recorded.

## Evidence and handoff

18 December 2026 • f0ab405. The park reuses the main plaza's garden kit: turf beds on grey sillar kerbs with clipped hedges, roses and iron hoops; the iron benches (seat 0.51 m) and three-lantern lamps; larger trees and palms. A moulded stone basin with water and a bronze San Francisco on a moulded pedestal replace the primitives. Views by day and night on both renderers against the main plaza: draws +6 to +11, frames 16.7 ms median, main plaza unchanged, entry +3.4 KB, no new assets. npm test 428/429 serial; the one failure, a WebGL 2 startup timeout, passed in isolation and belongs to CORE_10. The statue is a procedural approximation. Headless only. Merged locally at the user's request while the coordinator was away. [Evidence and limits](../evidence/ENV_44/README.md).
