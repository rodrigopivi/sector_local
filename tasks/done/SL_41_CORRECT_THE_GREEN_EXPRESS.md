# SL_41 — Correct the Green Express

Milestone: B1
Depends on: SL_40
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, src/cities/arequipa/ring/index.ts, tests/sl_40.test.mjs, tasks/evidence/SL_41, tasks/evidence/SL_40
Blocked by: none

## Outcome

A second review of mission 4 found faults that the first runs did not reach. Correct them before it is published.

## Acceptance

- [x] Whoever won, chose to play again and changed their mind sees no mark.
- [x] Nobody bumps into a person who is not there. After the mission its people move until the player is away, and then they leave.
- [x] A difficulty changed in the pause menu applies to the repeated delivery.
- [x] M03 announces another job only when there is one.
- [x] Checked in the running game. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

[Evidence](../evidence/SL_41/README.md). Changed tests: 142 passed. Smoke test: 3 passed. ENG_10: 7 passed. The M03 text was checked in the code only. Phones were not measured.
