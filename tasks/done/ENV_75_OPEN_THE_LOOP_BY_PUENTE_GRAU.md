# ENV_75 — Open the loop by Puente Grau

Milestone: A3
Depends on: REF_11, ENV_74
Priority: optional
Owner: iris
Writes: src/grau, src/terraces.ts, src/jerusalen, src/moran, src/places.ts, src/blocks.ts, src/barriers.ts, src/streets.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/sanFrancisco, src/santaCatalina, tests, tasks/evidence/ENV_75
Blocked by: none

## Outcome

Step 4 of REF_11, asked for by Rodrigo on 23 December 2026: Plaza San Francisco north, the centre of Puente Grau and Santa Catalina north, about 187 m. It closes a round trip from the church square past Puente Grau to Santa Catalina. West towards the bridge and east to Jerusalén stay behind rails for later cards.

## Acceptance

- [x] Place the streets on the mapped building lines and list every invented stretch of wall. Heights are provisional and agree with the game at both joins. Claim no measured elevation.
- [x] Walk and ride the loop both ways without a step or a stop. Rails close the arms that stay shut. `?grau=off` gives the previous map.
- [x] Add the drawing rules, rain, names and a few residents, and compare the views with everything drawn on both renderers.
- [x] Report memory, triangles and draws, and say what was not measured.

## Evidence and handoff

23 December 2026, commit 1882ede. [Report](../evidence/ENV_75/README.md). The loop is open by default, with `?grau=off` for the previous map. The report lists each invented stretch of wall. Heights are not measured. 1,128 tests passed, 7 skipped. Geometry rose by 7 to 8 MB. Frame time was not compared, no phone was used, and Rodrigo has not judged the pictures yet. West to the bridge needs heights. East to Jerusalén does not.
