# ENV_81 — Open Zela west and the north of Simón Bolívar

Milestone: A3
Depends on: ENV_80, DCC_19
Priority: optional
Owner: iris
Writes: src/bolivar, src/villalba, src/chili, src/santaCatalina, src/grau, src/places.ts, src/blocks.ts, src/barriers.ts, src/streets.ts, src/rain.ts, src/plaza.ts, src/traversal.ts, src/pedestrians.ts, src/residents, src/mercaderes, src/debug, src/fixtureLight.ts, README.md, tests/env_81.test.mjs, tests/env_75.test.mjs, tests/env_77.test.mjs, tests/env_79.test.mjs, tests/env_80.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/barriers.test.mjs, tests/cathedralLoop.test.mjs, tests/debug.test.mjs, tests/traversal.test.mjs, tests/rain.test.mjs, tests/santaCatalina.test.mjs, tasks/evidence/ENV_81
Blocked by: none

## Outcome

First step of the way from Puente Grau to Cruz Verde agreed with Rodrigo on 23 December 2026. Zela opens from Santa Catalina to Simón Bolívar and, 55 m further south, from Bolívar to Villalba. Bolívar opens from Puente Grau to the second part of Zela. The three join into a closed walk with Puente Grau and Villalba.

## Acceptance

- [x] Walk and ride the closed loop both ways without a step or a stop. Rails stand where streets go on.
- [x] Street lines come from the open map data. Heights meet every open street and are marked as estimates, with slopes listed.
- [x] `?bolivar=off` gives the previous map, with the same hash.
- [x] Day, night and rain on both renderers. Paving without holes and drawing rules checked.
- [x] Report start-up time, memory, triangles and draws, and say what was not measured.

## Evidence and handoff

Done on 23 December 2026. `tasks/evidence/ENV_81/README.md` has pictures, sources, heights, checks and weight. Joint run with DCC_21 and DCC_22: 1,204 passed, 7 skipped, none failed. Not measured: frame time and phones. Next: ENV_82, Ugarte.
