# ENV_84 — Open San Agustín from the plaza to Villalba

Milestone: A3
Depends on: ENV_83, DCC_21
Priority: optional
Owner: iris
Writes: tests/streets.test.mjs, src/bolivar, src/sanAgustin, src/streets.ts, src/terraces.ts, src/villalba, src/chili, src/santaCatalina, src/places.ts, src/blocks.ts, src/barriers.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/env_82.test.mjs, tests/env_83.test.mjs, tests/env_84.test.mjs, tests/env_77.test.mjs, tests/env_80.test.mjs, tests/env_81.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/santaCatalina.test.mjs, tasks/evidence/ENV_84
Blocked by: none

## Outcome

Fourth step of the way to Cruz Verde agreed with Rodrigo on 23 December 2026. Bolívar and Villalba go on from Moral to San Agustín, and San Agustín opens from the plaza to Villalba. The church of San Agustín (DCC_21) stands at its mapped place, with its forecourt open. Calle Sucre is open along the church. This covers what REF_12 and ENV_66 asked for with open map data instead of a separate survey.

## Acceptance

- [x] Walk and ride the closed loops both ways without a step or a stop. Rails stand where streets go on.
- [x] Street lines come from the open map data. Heights meet every open street and are marked as estimates.
- [x] A switch gives the previous map, with the same hash.
- [x] Day, night and rain on both renderers. Paving without holes and drawing rules checked.
- [x] Report start-up time, memory, triangles and draws, and say what was not measured.

## Evidence and handoff

Tested revision `3aad5ff`. Checks, measurements and limits are in [the evidence](../evidence/ENV_84/README.md). It covers what REF_12 and ENV_66 asked for, so those two cards can be retired; ENV_70 names ENV_66 as a dependency. Next: Cruz Verde, the first 127 m.
