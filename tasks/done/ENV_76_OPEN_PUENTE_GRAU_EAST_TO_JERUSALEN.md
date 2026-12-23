# ENV_76 — Open Puente Grau east to Jerusalén

Milestone: A3
Depends on: REF_11, ENV_75
Priority: optional
Owner: iris
Writes: src/grau, src/jerusalen, src/crossStreets, src/terraces.ts, src/places.ts, src/blocks.ts, src/barriers.ts, src/streets.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/sanFrancisco, src/debug, tests, tasks/evidence/ENV_76
Blocked by: none

## Outcome

Asked for by Rodrigo on 23 December 2026. Puente Grau from San Francisco to Jerusalén, about 190 m, and the last block of Jerusalén from Zela, about 130 m. Together they close a second loop in the north. The debug menu gains the streets opened since QA_04.

## Acceptance

- [x] Place the streets on the mapped building lines and list every invented stretch of wall. Heights are provisional and agree with the game at each join. Claim no measured elevation.
- [x] Walk and ride the loop both ways without a step or a stop. Rails close the arms that stay shut. One switch gives the previous map.
- [x] Add the drawing rules, rain, names and a few residents, and compare the views with everything drawn on both renderers.
- [x] The debug menu goes to the new streets, La Compañía and Puente Grau, and each place passes its placement check.
- [x] Report memory, triangles and draws, and say what was not measured.

## Evidence and handoff

23 December 2026, commit a94b9cc. [Report](../evidence/ENV_76/README.md). Open by default, with `?graueste=off` for the previous map. The report lists each invented stretch of wall. Heights are not measured, and open elevation data suggests the east end should stand about 10 m higher. Geometry rose by 15 to 16 MB. Frame time was not compared, no phone was used, and Rodrigo has not judged the pictures yet.
