# ENV_86 — Open Bolognesi from the plaza to Cruz Verde and on to the edge of the valley

Milestone: A3
Depends on: ENV_85
Priority: optional
Owner: iris
Writes: src/bolivar, src/streets.ts, src/terraces.ts, src/villalba, src/chili, src/santaCatalina, src/places.ts, src/blocks.ts, src/barriers.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/streets.test.mjs, tests/env_85.test.mjs, tests/facades.test.mjs, tests/env_86.test.mjs, tests/env_82.test.mjs, tests/env_83.test.mjs, tests/env_84.test.mjs, tests/env_77.test.mjs, tests/env_80.test.mjs, tests/env_81.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/santaCatalina.test.mjs, tasks/evidence/ENV_86, src/moran, src/cathedral.ts, tests/env_74.test.mjs
Blocked by: none

## Outcome

Rodrigo asked on 23 December 2026 to connect Puente Bolognesi with San Juan de Dios. General Morán is open to the plaza. This opens Calle Puente Bolognesi from the corner of La Merced west, with Sucre and Cruz Verde down to it, as far as the ground stays high. The way down to the bridge is ENV_87.

## Acceptance

- [x] Walk and ride the closed loops both ways without a step or a stop. Rails stand where streets go on.
- [x] Street lines come from the open map data. Heights meet every open street and are marked as estimates.
- [x] A switch gives the previous map, with the same hash.
- [x] Day, night and rain on both renderers. Paving without holes and drawing rules checked.
- [x] Report start-up time, memory, triangles and draws, and say what was not measured.

## Evidence and handoff

Tested revision `bfe43b2`. Checks, measurements and limits are in [the evidence](../evidence/ENV_86/README.md). Next: ENV_87, La Marina to Puente Bolognesi.
