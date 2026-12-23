# ENV_73 — Open Jerusalén to Zela

Milestone: A3
Depends on: ENV_72, CORE_35
Priority: optional
Owner: iris
Writes: src/jerusalen, src/blocks.ts, src/barriers.ts, src/rain.ts, src/places.ts, src/pedestrians.ts, src/plaza.ts, src/traversal.ts, src/mercaderes/route.ts, src/sanFrancisco, src/crossStreets, references/expansion/jerusalen, tests/env_73.test.mjs, tests/env_72.test.mjs, tests/env_69.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/cathedralLoop.test.mjs, tests/sanFranciscoLoop.test.mjs, tests/core_33.test.mjs, tests/core_34.test.mjs, tests/geo_12.test.mjs, tests/dcc_14.test.mjs, tasks/evidence/ENV_73
Blocked by: none

## Outcome

Open Jerusalén from Ugarte to Zela and the east end of Zela (JE3 and ZEE in [REF_11](../evidence/REF_11/README.md)): 223 m of new street and one more walking loop, the third step of the build order.

## Acceptance

- [ ] Map street edges and corners from the open data first. Only half of Zela's outlines are drawn on the map, so list every stretch of wall that is invented.
- [ ] Walk and ride the new loop both ways. Check collision, rails, rain, residents and lamps at both joins. Keep an off switch that gives the previous map exactly.
- [ ] Heights stay provisional and are marked so. Compare cost with the previous build on both renderers. Run npm test and let Rodrigo judge the picture.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_73/README.md`.
