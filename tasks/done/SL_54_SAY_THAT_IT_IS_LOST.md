# SL_54 — Say clearly that mission 1 is lost

Milestone: B1
Depends on: SL_53
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/opening.ts, src/cities/arequipa/lost.ts, src/cities/arequipa/lost.css, src/walk.ts, tests, tasks/evidence/SL_26, tasks/evidence/SL_54
Blocked by: none

## Outcome

The owner asks that after a miss or a hit on a person the screen says clearly that the player lost, and that the mission begins from nothing, not from the gallery.

## Acceptance

- [x] The whole screen says that the mission is lost, and why, until the player begins again.
- [x] The player is back with the administrator, with no pigeons counted, and takes the job again.
- [x] Played with keys and by touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Pictures are in [`tasks/evidence/SL_54`](../evidence/SL_54). The robot is `tasks/evidence/SL_26/play.mjs` with `LOSE=miss|person`.

- Lost by a miss and by a person with keys, and by a miss by touch. Each time the player was back with the administrator, with 0 of 8, and could not walk behind the screen.
- After a loss: climbed again on foot, 8 of 8, and mission 2 began.
- Full suite: 1521 pass, 0 fail, 7 skipped. Smoke 3/3. The card behind the screen was hidden after that; the tests of the opening and the touch play were repeated.
- Not checked: a real phone.
