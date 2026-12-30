# SL_50 — The pickpocket fights back

Milestone: B1
Depends on: SL_49
Priority: required
Owner: claude
Writes: src/cities/arequipa/takedown.ts, src/cities/arequipa/crates.ts, src/cities/arequipa/pursuit.ts, src/cities/arequipa/runner.ts, src/walk.ts, src/traversal.ts, tests/sl_50.test.mjs, tests/sl_20.test.mjs, tasks/evidence/SL_20, tasks/evidence/SL_29, tasks/evidence/SL_50
Blocked by: none

## Outcome

The owner says that the pickpocket of mission 2 is very easy to catch and that it needs something more. Today it is one key after holding sprint. The chase asks for jumps, timing and more than one catch.

## Acceptance

- [x] He breaks free when caught, once on Easy, twice on Normal and Hard, and runs on. The last catch holds.
- [x] He swerves when the player is close. A catch at the wrong moment costs a stumble, except on Easy.
- [x] He tips crates into the way. They can be jumped or walked round, and nobody gets stuck.
- [x] The way is long enough for every level, on open ground, with nothing in it.
- [x] Easy can be won without sprinting. A perfect run on Hard can be won. Standing still loses.
- [x] Won with keys and by touch, lost and tried again. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Played in the game with keys on Easy (without a sprint), Normal and Hard, and by touch on Normal, all won, with 0 page errors. Lost by standing still, and tried again. Left, paused and replayed. Missions 2 to 3 in one go.
Tests that depend on the change: 838 passed. Smoke 3/3. A player who landed in a crate was held there: found by touch, fixed and tested.
Not checked: a real phone. [Pictures and notes](../evidence/SL_50/README.md)
