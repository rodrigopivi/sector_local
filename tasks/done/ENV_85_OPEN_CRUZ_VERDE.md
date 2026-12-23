# ENV_85 — Open the first part of Cruz Verde

Milestone: A3
Depends on: ENV_84
Priority: optional
Owner: iris
Writes: src/bolivar, src/streets.ts, src/terraces.ts, src/villalba, src/chili, src/santaCatalina, src/places.ts, src/blocks.ts, src/barriers.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/streets.test.mjs, tests/env_85.test.mjs, tests/env_82.test.mjs, tests/env_83.test.mjs, tests/env_84.test.mjs, tests/env_77.test.mjs, tests/env_80.test.mjs, tests/env_81.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/santaCatalina.test.mjs, tasks/evidence/ENV_85
Blocked by: none

## Outcome

Fifth step of the way to Cruz Verde agreed with Rodrigo on 23 December 2026. South of San Agustín, Villalba becomes Cruz Verde. Its first 127 m open and end at a rail. The rest of the street and Puente Bolognesi come later.

## Acceptance

- [x] Walk and ride Cruz Verde to its rail and back without a step or a stop. The bend at San Agustín is open on both sidewalks.
- [x] Street lines come from the open map data. Heights meet every open street and are marked as estimates.
- [x] A switch gives the previous map, with the same hash.
- [x] Day, night and rain on both renderers. Paving without holes and drawing rules checked.
- [x] Report start-up time, memory, triangles and draws, and say what was not measured.

## Evidence and handoff

Tested revision `d4ce951`. Checks, measurements and limits are in [the evidence](../evidence/ENV_85/README.md). Next, after the phone test: La Marina south to San Agustín.
