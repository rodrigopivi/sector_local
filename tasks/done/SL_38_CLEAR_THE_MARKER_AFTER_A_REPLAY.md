# SL_38 — Clear the marker after a replay

Milestone: B1
Depends on: SL_37
Priority: required
Owner: claude
Writes: src/cities/arequipa/ring, tasks/evidence/SL_33
Blocked by: none

## Outcome

Rodrigo opened the fight by the replay address, won, and the plaza and the maps still marked it. SL_36 cleared the marker only for a normal start.

## Acceptance

- [x] After a replay opened by address is won or left, no marker, distance or card stays, and loading the page again does not bring it back.
- [x] Played with keys from the replay address to the plaza. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Played with keyboard from the replay address: won, left, loaded again, and a second replay left early. [Evidence](../evidence/SL_33/README.md#played). Changed tests: 142 passed, 1 skipped. Smoke test: 3 passed. The full suite is owed before the next push.
