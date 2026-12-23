# ENV_72 — Open Jerusalén to Ugarte

Milestone: A3
Depends on: GEO_12, CORE_34, REF_15
Priority: optional
Owner: iris
Writes: src/jerusalen, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/cathedralLoop.test.mjs, tests/sanFranciscoLoop.test.mjs, tests/art_22.test.mjs, src/blocks.ts, src/mercaderes/route.ts, src/sanFrancisco, tests/env_69.test.mjs, tests/core_33.test.mjs, tests/core_34.test.mjs, tests/geo_12.test.mjs, src/crossStreets, src/barriers.ts, src/traversal.ts, src/rain.ts, src/pedestrians.ts, src/plaza.ts, src/places.ts, references/expansion/jerusalen, tests/env_72.test.mjs, tasks/evidence/ENV_72
Blocked by: none

## Outcome

Open Jerusalén from Moral to Ugarte and the east end of Ugarte (JE2 and UGE in [REF_11](../evidence/REF_11/README.md)): 221 m of new street and one more walking loop. Rodrigo approved it as the next part of the map on 23 December 2026.

## Acceptance

- [x] Map street edges and corners from the open data first. The map shows only 5.4 m between buildings near (188, -204). Treat that as doubtful until a photograph shows it, and record the width used.
- [x] Walk and ride the new loop both ways. Check collision, rails, rain, residents and lamps at both joins. Keep an off switch that gives the previous map exactly.
- [x] Heights stay provisional and are marked so. Compare cost with the previous build on both renderers. Run npm test and let Rodrigo judge the picture.

## Evidence and handoff

23 December 2026, commit c6aeb75. [Report](../evidence/ENV_72/README.md). Jerusalén runs on to Ugarte and Ugarte back to San Francisco, open by default, with `?ugarte=off` for the previous map. The 5.4 m corner follows the map and stays doubtful until it is photographed. 1,082 tests passed, 7 skipped. Geometry rose by 14 to 16 MB. Frame time was not compared, no phone was used, and Rodrigo has not judged the pictures yet.
