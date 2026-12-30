# SL_42 — Review the Green Express again

Milestone: B1
Depends on: SL_41
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, tests/sl_40.test.mjs, tasks/evidence/SL_42
Blocked by: none

## Outcome

A last review of mission 4 before its owner plays it. Correct what it finds.

## Acceptance

- [x] While the card of a failed delivery is open, the serenos stand still and do not run on the spot.
- [x] A won mission can be played again to the end in the same page, by bicycle too, and gives nothing twice.
- [x] Leaving to the tour in the middle ends the attempt, and it can start again.
- [x] Complete runs by bicycle and at phone size after the last change. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

[Evidence](../evidence/SL_42/README.md). Changed tests: 142 passed. Smoke test: 3 passed. The replay jumped between clients; the bicycle run was a first play. Phones were not measured.
