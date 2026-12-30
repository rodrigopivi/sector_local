# SL_43 — Give a warning before the chase

Milestone: B1
Depends on: SL_42
Priority: required
Owner: claude
Writes: src/cities/arequipa/express, tests/sl_40.test.mjs, tasks/evidence/SL_40, tasks/evidence/SL_41, tasks/evidence/SL_42, tasks/evidence/SL_43
Blocked by: none

## Outcome

The owner played mission 4 and was caught as soon as they stood in front of a sereno. Measured on Normal: 0.7 seconds from 3 metres. Whoever is seen must have time to react and a real chance to get away. The owner also found the deliveries too near, around the same plaza.

## Acceptance

- [x] A sereno who has seen the player whistles and stands still before running. The card says what to do.
- [x] On Easy and Normal, whoever turns round one second after the whistle and only holds the keys to walk gets away, from 3 metres too.
- [x] Standing still is still caught, and walking along the middle of the street is still seen.
- [x] The four clients wait outside the plaza, each some 225 to 315 metres of walk from the one before.
- [x] Whoever is caught goes on from a calm place a little before, and not from the beginning of the delivery.
- [x] Checked in the running game with real keys. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

[Evidence](../evidence/SL_43/README.md). Changed tests: 152 passed. Smoke test: 3 passed. The owner has not judged the new difficulty yet.
