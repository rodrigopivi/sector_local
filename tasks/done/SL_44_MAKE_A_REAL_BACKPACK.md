# SL_44 — Make a real backpack

Milestone: B1
Depends on: SL_43
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, tests/sl_40.test.mjs, tasks/evidence/SL_44
Blocked by: none

## Outcome

The owner says that the backpack of mission 4 looks like a square. Give it the shape, straps and details of a real one, and review the mission once more with players who play badly.

## Acceptance

- [x] From behind, the side and the front it reads as a backpack: rounded, with straps over the shoulders, a pocket and zips.
- [x] It stays on the body without passing through it when the player stands, runs and rides.
- [x] Many random players, on every difficulty, leave no sereno inside a wall, lost or in an endless chase.
- [x] Every client and beat was looked at in the running game. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

[Evidence](../evidence/SL_44/README.md). Changed tests: 153 passed. Smoke test: 3 passed. The player has no crouch outside the ring, so that pose was taken out of the card.
