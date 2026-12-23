# ENV_74 — Open General Morán and San Juan de Dios

Milestone: A3
Depends on: ENV_73, DCC_16
Priority: optional
Owner: iris
Writes: src/moran, src/compania, src/jerusalen, src/places.ts, src/blocks.ts, src/barriers.ts, src/streets.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, assets-source/blender/architecture/compania, tools/blender/compania, tests/env_74.test.mjs, tests/dcc_16.test.mjs, tests/env_73.test.mjs, tests/env_72.test.mjs, tests/env_69.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/traversal.test.mjs, tests/cathedralLoop.test.mjs, tests/core_33.test.mjs, tests/core_34.test.mjs, tests/gen_02.test.mjs, tests/gen_06.test.mjs, tests/gen_07.test.mjs, tests/gen_32.test.mjs, tests/mercaderes.test.mjs, tests/facades.test.mjs, tests/streets.test.mjs, tasks/evidence/ENV_74
Blocked by: none

## Outcome

Open General Morán from the plaza and San Juan de Dios back to Mercaderes (GMO and SJ1 in [REF_11](../evidence/REF_11/README.md)): 217 m of new street, one more walking loop, and La Compañía in its place. Rodrigo asked for it on 23 December 2026 and wants the streets to go on to Puente Grau next.

## Acceptance

- [x] Follow the mapped lines in REF_16 and list every stretch of wall that is invented. Remove the invented house that stands where the church is.
- [x] Walk and ride the loop both ways. Check collision, rails, rain, residents and lamps at both joins. Keep an off switch that gives the previous map exactly.
- [x] Heights stay provisional and are marked so. Compare cost with the previous build on both renderers. Run npm test and let Rodrigo judge the picture.

## Evidence and handoff

23 December 2026, commit 8b2e42a. [Report](../evidence/ENV_74/README.md). General Morán, San Juan de Dios and La Compañía are open by default, with `?moran=off` for the previous map. The report lists each invented stretch of wall. 1,116 tests passed, 7 skipped. Geometry rose by 18 MB. Frame time was not compared, no phone was used, and Rodrigo has not judged the pictures yet. The carving of the church is the next card.
