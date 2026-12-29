# MOD_20 — Remove dead code and old experiments

Milestone: A3
Depends on: MOD_19, CORE_43
Priority: optional
Owner: sweeper
Writes: src, content/assets/sanFrancisco, tsconfig.json, README.md, tasks/OPTIMIZATION.md, tools/geo/pilot, tools/blender/portal, tools/capture.mjs, tools/check-leaf-texture.mjs, tools/fountain-drift.mjs, tools/fountain-layers.mjs, tools/fountain-lod.mjs, tools/fountain-mipmaps.mjs, tools/fountain-veil.mjs, tools/webgl-drift.mjs, tests/arcade.test.mjs, tests/arcadeBuilding.test.mjs, tests/architecture.test.mjs, tests/barriers.test.mjs, tests/capture.test.mjs, tests/cathedralLoop.test.mjs, tests/core_28.test.mjs, tests/core_33.test.mjs, tests/core_40.test.mjs, tests/crossStreets.test.mjs, tests/dcc_04.test.mjs, tests/dcc_06.test.mjs, tests/dcc_08.test.mjs, tests/dcc_09.test.mjs, tests/dcc_14.test.mjs, tests/dcc_15.test.mjs, tests/dcc_16.test.mjs, tests/dcc_19.test.mjs, tests/dcc_20.test.mjs, tests/dcc_26.test.mjs, tests/dcc_27.test.mjs, tests/debug.test.mjs, tests/elevations.test.mjs, tests/env_59.test.mjs, tests/env_89.test.mjs, tests/env_90.test.mjs, tests/facades.test.mjs, tests/footPlant.test.mjs, tests/fountain-drift.test.mjs, tests/fountain-layers.test.mjs, tests/fountain-lod.test.mjs, tests/fountain-mipmaps.test.mjs, tests/fountain-veil.test.mjs, tests/gen_02.test.mjs, tests/gen_06.test.mjs, tests/gen_07.test.mjs, tests/gen_08.test.mjs, tests/gen_09.test.mjs, tests/gen_11.test.mjs, tests/gen_12.test.mjs, tests/gen_13.test.mjs, tests/gen_32.test.mjs, tests/gen_34.test.mjs, tests/geo_08.test.mjs, tests/geo_12.test.mjs, tests/leaf-texture.test.mjs, tests/livingStreets.test.mjs, tests/mercaderes.test.mjs, tests/passage.test.mjs, tests/pedestrians.test.mjs, tests/plaza.test.mjs, tests/portalStairs.test.mjs, tests/progression.test.mjs, tests/rain.test.mjs, tests/riding.integration.test.mjs, tests/riding.test.mjs, tests/sanFranciscoChurch.test.mjs, tests/sanFranciscoFurniture.test.mjs, tests/sanFranciscoIntegration.test.mjs, tests/sanFranciscoLayout.test.mjs, tests/sanFranciscoLoop.test.mjs, tests/sanFranciscoRoute.test.mjs, tests/sanFranciscoWalkers.test.mjs, tests/santaCatalina.test.mjs, tests/scenery.test.mjs, tests/shell.test.mjs, tests/startup-budget.test.mjs, tests/streetDetail.test.mjs, tests/streetJoins.test.mjs, tests/sunrise.test.mjs, tests/sl_01.test.mjs, tests/sl_02.test.mjs, tests/sl_17.test.mjs, tests/sl_18.test.mjs, tests/sl_22.test.mjs, tests/traversal.test.mjs, tests/webgl-drift.test.mjs, tests/mod_20.test.mjs, tests/walk.test.mjs, tasks/evidence/MOD_20
Blocked by: none

## Outcome

Remove what MOD_19 marked for removal and Rodrigo approved where asked. One commit per subject, so each can be reverted alone. The game looks and plays the same.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Every removal is on [the list of MOD_19](../evidence/MOD_19/README.md). Evidence, sources and licences stay.
- [x] Pictures of the same views before and after show no change on both renderers.
- [x] Tests of removed code go with it. No other test is weakened.
- [x] Report lines, build bytes and start-up before and after.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `e621d3e`. [What went, sizes, pictures and tests](../evidence/MOD_20/README.md). 1,287 of 1,295 tests passed, 7 skipped. One failure of `debug` did not come back in 13 more runs and has no known cause. Two limits of the pictures: a few far people differ, and letter edges on the panel "Vista" by at most 8 of 255. Leftovers: MOD_21.
