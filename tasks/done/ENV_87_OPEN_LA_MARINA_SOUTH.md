# ENV_87 — Open La Marina to Puente Bolognesi, with Ugarte, Moral and San Agustín down to it

Milestone: A3
Depends on: ENV_86, DCC_24
Priority: optional
Owner: iris
Writes: src/bolivar, src/streets.ts, src/terraces.ts, src/villalba, src/chili, src/santaCatalina, src/places.ts, src/blocks.ts, src/barriers.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/streets.test.mjs, tests/env_85.test.mjs, tests/env_86.test.mjs, tests/env_87.test.mjs, tests/env_82.test.mjs, tests/env_83.test.mjs, tests/env_84.test.mjs, tests/env_77.test.mjs, tests/env_80.test.mjs, tests/env_81.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/santaCatalina.test.mjs, tasks/evidence/ENV_87, src/marina, src/grau, src/bridge, tests/env_78.test.mjs, tests/env_79.test.mjs, src/puenteBolognesi, src/vehicles, src/sanFrancisco/traffic.ts, tests/dcc_24.test.mjs, tests/bicycle.test.mjs, tests/sanFranciscoTraffic.test.mjs, tests/facades.test.mjs
Blocked by: none

## Outcome

La Marina goes on from its present rail south under Puente Bolognesi. Ugarte, Moral and San Agustín climb steeply from it to Villalba, and Calle Puente Bolognesi goes over the bridge (DCC_24) to a rail on the far side. Rodrigo asked for these on 23 December 2026 and pointed out the steep climbs.

## Acceptance

- [x] Walk and ride the closed loops both ways without a step or a stop. Rails stand where streets go on.
- [x] Street lines come from the open map data. Heights meet every open street and are marked as estimates.
- [x] A switch gives the previous map, with the same hash.
- [x] Day, night and rain on both renderers. Paving without holes and drawing rules checked.
- [x] Report start-up time, memory, triangles and draws, and say what was not measured.
- [x] The steep streets can be climbed on foot and by bicycle, and their houses and doorsteps follow the slope.

## Evidence and handoff

Tested revision `2f6dc15`, evidence `e9a09cd`. Checks, measurements and limits are in [the evidence](../evidence/ENV_87/README.md). Open: memory on phones (607 MB on the longest lap, 555 MB with `&sectors`), lamps on La Marina, and the wait before the first rain.
