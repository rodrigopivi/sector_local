# SL_36 — Clear the marker after the last mission

Milestone: B1
Depends on: SL_35
Priority: required
Owner: claude
Writes: src/cities/arequipa/ring, src/cities/arequipa/opening.ts, tests/sl_30.test.mjs, tasks/evidence/SL_33
Blocked by: none

## Outcome

Rodrigo won the fight, returned to the plaza, and the map, the small map and the plaza still marked the courtyard to start again. A finished mission must not look pending.

## Acceptance

- [x] After winning M03 and leaving, there is no marker in the plaza or on the map, and no card. The same after loading the page again.
- [x] The victory card says that there are no more missions for now, and still offers a replay. `?replay=M03` still opens it.
- [x] Losing or leaving before winning keeps the marker. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Played with keyboard: a loss, a win, leaving, loading again and a replay by address. [Evidence](../evidence/SL_33/README.md#played). Changed tests: 142 passed, 1 skipped. Smoke test: 3 passed. The full suite is owed before the next push.
