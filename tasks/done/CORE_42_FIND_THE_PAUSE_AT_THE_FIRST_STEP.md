# CORE_42 — Find the pause at the first step

Milestone: A3
Depends on: CORE_41, ENG_01, MOD_20
Priority: optional
Owner: sweeper
Writes: src/walk.ts, src/main.ts, src/residents, src/residentLooks.ts, src/gradualDraws.ts, src/cities/arequipa/start.ts, tools/residents, tests/gen_34.test.mjs, tests/core_42.test.mjs, tasks/evidence/CORE_42, src/pedestrians.ts, src/lighting.ts
Blocked by: none

## Outcome

Right after the game starts, the picture often stops for 0.5 to 0.8 seconds when the player takes the first step. It is worse on WebGL 2 and older than CORE_41 and DCC_27. Because of it the timed key press in `tests/gen_34.test.mjs` fails in full runs. `tasks/evidence/DCC_27/stall.mjs` measures it.

[ENG_01](../evidence/ENG_01/README.md) found the cause: the residents arrive at that moment. Two large pictures, faces and clothes, go to the graphics chip in one frame, 90 of 168 ms on WebGPU and 156 of 273 ms on WebGL 2. The rest is shader text, bodies, and on WebGL 2 waiting for shader programs.

## Acceptance

- [x] The cause is named with a measurement (ENG_01).
- [x] No frame over 200 ms in the first two seconds after the player can walk, or a written reason why not.
- [x] The test in gen_34 passes in three full runs without a weaker limit for the distance.

## Evidence and handoff

25 December 2026, tested at `5234605`. [Evidence](../evidence/CORE_42/README.md). The pause of the arriving residents is gone on both renderers: at most 83 ms on WebGPU and 89 ms on WebGL 2 in ten starts each. A longer frame remains when the graphics driver does not know the shaders, on main too. That is the written reason of the second point, and [CORE_49](../done/CORE_49_PREPARE_THE_FIRST_VISIT.md) takes it. gen_34 passed three full runs in a row, after one failure right after imitated first visits. In the last full run one browser test failed, "player moves", for the same reason. Phones were not measured.
