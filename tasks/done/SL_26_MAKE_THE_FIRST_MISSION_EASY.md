# SL_26 — Make the first mission easy to understand and finish

Milestone: A3
Depends on: SL_25
Priority: required
Owner: claude
Writes: src/pigeons.ts, src/cities/arequipa/flock.ts, src/cities/arequipa/pellets.ts, src/cities/arequipa/gallery.ts, src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, content/scenarios/arequipa.json, GAME_DESIGN_PLAN.md, tests/sl_16.test.mjs, tests/sl_19.test.mjs, tests/sl_24.test.mjs, tests/sl_25.test.mjs, tests/sl_26.test.mjs, tests/pigeons.test.mjs, tasks/evidence/SL_26
Blocked by: none

## Outcome

Rodrigo hit 11 of 12 pigeons on 29 December 2026, saw no more birds and ran out of time. The last flock could settle where trees and hedges hide it from the railing, and a frightened flock stayed in the air for 10 to 16 s. They ask for a simpler first mission and an introduction that says clearly what it is about.

## Acceptance

- [x] Birds land only on paving that a person can walk to and that is seen from the railing. There are always more birds than the mission needs.
- [x] Any pigeon counts, there is no time limit, and the pellet strikes where the cross points at every range.
- [x] Before accepting, the player reads who asks, why, what to do step by step, the controls and the reward, on a desktop and on a phone.
- [x] Old saves stay valid. Play it from start to end with real input, with shots at one flock only as well. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Eight pigeons of any flock, no clock, no retry screen. The save format is unchanged: each second pigeon reports one of the four flocks to the campaign. The guide also corrects a player who climbs one floor too high; `src/cities/arequipa/gallery.ts` was added to Writes for that. `tests/sl_26.test.mjs` replaces `tests/sl_25.test.mjs`.

Played with real input on a desktop and a phone, and at one flock only: [evidence](../evidence/SL_26/README.md). Changed tests: 190 passed, 1 skipped. Smoke test passed. The full suite is owed before the next push.
