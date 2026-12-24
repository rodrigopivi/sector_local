# CORE_42 — Find the pause at the first step

Milestone: A3
Depends on: CORE_41
Priority: optional
Owner: unassigned
Writes: src/walk.ts, src/main.ts, tests/gen_34.test.mjs, tests/core_42.test.mjs, tasks/evidence/CORE_42
Blocked by: none

## Outcome

Right after the game starts, the picture often stops for 0.5 to 0.8 seconds when the player takes the first step. It is worse on WebGL 2 and older than CORE_41 and DCC_27. Because of it the timed key press in `tests/gen_34.test.mjs` fails in full runs. `tasks/evidence/DCC_27/stall.mjs` measures it.

## Acceptance

- [ ] The cause is named with a measurement. Ten starts with and without the new Cathedral tell whether it makes the pause more frequent.
- [ ] No frame over 200 ms in the first two seconds after the player can walk, or a written reason why not.
- [ ] The test in gen_34 passes in three full runs without a weaker limit for the distance.

## Evidence and handoff

Pending.
