# CORE_36 — Keep the camera above the deck of Puente Bolognesi

Milestone: A3
Depends on: ENV_87
Priority: optional
Owner: iris
Writes: src/traversal.ts, src/follow.ts, tests/core_36.test.mjs, tasks/evidence/CORE_36
Blocked by: none

## Outcome

Rodrigo reported on 23 December 2026 that the camera drops under the floor while walking Puente Bolognesi. The arches under the deck were taken for a ceiling. The camera must stay above the deck on both bridges, and still stay below the stone when the player walks on La Marina.

## Acceptance

- [ ] Walk both bridges from end to end, looking all round at every zoom: the camera stays above the deck.
- [ ] Walk La Marina under both bridges: the camera stays below the stone.
- [ ] The new test fails on the old code.

## Evidence and handoff

Pending.
