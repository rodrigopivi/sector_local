# SL_27 — Make the chase harder

Milestone: A3
Depends on: SL_20
Priority: required
Owner: claude
Writes: src/cities/arequipa/takedown.ts, src/settings.ts, tests/sl_20.test.mjs, tasks/evidence/SL_20
Blocked by: none

## Outcome

Rodrigo played M02 on 29 December 2026 and found it too easy. The chase follows the difficulty of the pause menu. Easy keeps the first version. Normal, which everybody begins with, needs a sprint through most of the route. Hard also needs a quick start.

## Acceptance

- [x] On Normal a player who sprints catches the thief late in the route, and one who never sprints does not. On Easy both catch him.
- [x] Hard can be won by a quick player who sprints, and not after a late start.
- [x] Trying again stays immediate, and the card says where to change the difficulty after a lost chase. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Simulated for quick, slow and walking players on each level, and played on Normal and Hard with keyboard and on Normal by touch. [Evidence](../evidence/SL_20/README.md#harder-by-difficulty-sl_27).

Changed tests and smoke test passed. The full suite is owed before the next push. A real phone was not used.
