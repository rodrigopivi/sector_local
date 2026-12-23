# ENV_82 — Open Ugarte west of Santa Catalina

Milestone: A3
Depends on: ENV_81
Priority: optional
Owner: iris
Writes: src/bolivar, src/villalba, src/chili, src/santaCatalina, src/places.ts, src/blocks.ts, src/barriers.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/env_82.test.mjs, tests/env_77.test.mjs, tests/env_80.test.mjs, tests/env_81.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/santaCatalina.test.mjs, tasks/evidence/ENV_82
Blocked by: none

## Outcome

Second step of the way to Cruz Verde agreed with Rodrigo on 23 December 2026. Villalba and Simón Bolívar go on from Zela to Ugarte, and Ugarte opens from Santa Catalina to Bolívar and from Bolívar to Villalba. The back wall of the convent stands along Bolívar.

## Acceptance

- [x] Walk and ride the closed loops both ways without a step or a stop. Rails stand where streets go on.
- [x] Street lines come from the open map data. Heights meet every open street and are marked as estimates.
- [x] A switch gives the previous map, with the same hash.
- [x] Day, night and rain on both renderers. Paving without holes and drawing rules checked.
- [x] Report start-up time, memory, triangles and draws, and say what was not measured.

## Evidence and handoff

Done on 23 December 2026. `tasks/evidence/ENV_82/README.md`. Not measured: frame time and phones. Next: Moral with Casa del Moral (`src/casaMoral`, ready), after Rodrigo's phone test.
