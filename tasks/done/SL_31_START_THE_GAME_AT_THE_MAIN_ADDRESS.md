# SL_31 — Start the game at the main address

Milestone: A3
Depends on: SL_29
Priority: required
Owner: claude
Writes: src/instances/registry.ts, tests/mod_26.test.mjs, tests/smoke.mjs, tools, README.md, tasks/evidence/SL_31
Blocked by: none

## Outcome

On 29 December 2026 Rodrigo asked why the main address does not start the game. It opened the guided camera tour, which is older than the missions. Now it starts the missions.

## Acceptance

- [x] The address without parameters starts the next mission of the save, on a new browser the first one. `?campaign=opening` still does the same.
- [x] `?play` stays the free walk, and `?tour` opens the guided tour. Tools that need the tour ask for it.
- [x] Seen in a production build on both renderers. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Seen in a production build on both renderers. [Evidence](../evidence/SL_31/README.md). Changed tests: 159 passed, 1 skipped. Smoke test: 3 passed. The full suite is owed before the next push.

For SL_30: the plain address now uses the opening mode, so M03 also opens there once M02 is complete.
