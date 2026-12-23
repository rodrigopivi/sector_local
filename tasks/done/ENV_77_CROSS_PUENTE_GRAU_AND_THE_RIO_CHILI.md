# ENV_77 — Cross Puente Grau and the Río Chili

Milestone: A3
Depends on: REF_17, DCC_18, ENV_75
Priority: optional
Owner: iris
Writes: assets-source/blender/architecture/puenteGrau, tests/dcc_18.test.mjs, tasks/evidence/DCC_18, src/chili/layout.ts, src/chili/mode.ts, src/chili/build.ts, src/chili/walkers.ts, src/chili/levels.ts, src/bridge, src/grau, src/santaCatalina, src/sanFrancisco, src/crossStreets, src/terraces.ts, src/places.ts, src/blocks.ts, src/barriers.ts, src/streets.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/footPlant.ts, src/protagonist.ts, src/rideControl.ts, src/walk.ts, src/follow.ts, src/pedestrians.ts, src/residents, src/mercaderes, src/debug, src/lighting.ts, src/fixtureLight.ts, src/skyline.ts, README.md, tests/env_77.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/cathedralLoop.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/env_75.test.mjs, tests/env_76.test.mjs, tasks/evidence/ENV_77
Blocked by: none

## Outcome

Puente Grau west from Santa Catalina over the bridge to the oval, with the river, its banks and walls, and Avenida La Marina below. The player crosses the bridge and can also go down to La Marina.

## Acceptance

- [x] Deck and lower road overlap in plan. Walking, riding, collision, camera, rain and residents keep to their own level and never jump between them.
- [x] Cross both ways, and go down and back up, without a step or a stop. Nobody can fall or climb into the river.
- [x] Heights come from REF_17 and are marked estimated. Slopes are listed.
- [x] Draw water, banks and the view up the river to the volcanoes on both renderers, by day and at night, with the drawing rules.
- [x] Report memory, triangles and draws, and say what was not measured.

## Evidence and handoff

23 December 2026. [Report](../evidence/ENV_77/README.md). Walk or ride over the bridge to the oval, or down at Villalba and under both road arches. 1,165 tests passed. The crossing adds 42 MB of geometry once visited. Frame time and phones were not measured. Rodrigo has not judged it yet.
