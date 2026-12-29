# SL_34 — Bend the arms the right way

Milestone: B1
Depends on: SL_33
Priority: required
Owner: claude
Writes: src/cities/arequipa/ring, tests/sl_33.test.mjs, tasks/evidence/SL_33
Blocked by: none

## Outcome

Rodrigo saw an arm bend as if dislocated when kicking in the ring, standing and crouched. The elbow always pointed down, also when the hand goes behind the body.

## Acceptance

- [x] No elbow bends backwards in any blow or reaction, on either side, at any tick. A test measures it.
- [x] Seen on the kick and the sweep of both fighters. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Measured on every blow and reaction, on both sides, and seen on the kick, the sweep and the other blows. [Evidence](../evidence/SL_33/README.md#bodies). Changed tests: 150 passed, 1 skipped. Smoke test: 3 passed. The full suite is owed before the next push.
