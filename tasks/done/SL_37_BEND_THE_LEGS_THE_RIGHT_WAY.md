# SL_37 — Bend the legs the right way

Milestone: B1
Depends on: SL_36
Priority: required
Owner: claude
Writes: src/cities/arequipa/ring, tests/sl_33.test.mjs, tasks/evidence/SL_33
Blocked by: none

## Outcome

Rodrigo pressed K twice, and the leg of the second kick looked dislocated. The second kick is the high one, and it starts from the first.

## Acceptance

- [x] No knee bends backwards and no thigh leaves the range of a hip, in any blow, reaction or chain of two blows, on either side, at any tick. A test measures it.
- [x] Two kicks in a row are seen tick by tick, near, for both fighters. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Two kicks in a row seen tick by tick on both fighters, and the other blows at their contact. [Evidence](../evidence/SL_33/README.md#bodies). Changed tests: 150 passed, 1 skipped. Smoke test: 3 passed. The full suite is owed before the next push.
