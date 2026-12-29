# SL_35 — Keep the shoulders in range

Milestone: B1
Depends on: SL_34
Priority: required
Owner: claude
Writes: src/cities/arequipa/ring, tests/sl_33.test.mjs, tasks/evidence/SL_33
Blocked by: none

## Outcome

After SL_34 Rodrigo still saw an arm bend backwards as if dislocated in the crouched kick. The elbow was measured, but not how far the whole arm goes behind the body.

## Acceptance

- [x] No arm goes further behind the chest than a shoulder allows, in any blow or reaction, on either side, at any tick. A test measures it.
- [x] The crouched kick is seen frame by frame, near, for both fighters. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Both kicks and the high kick seen tick by tick, and the two kicks also on the rival. [Evidence](../evidence/SL_33/README.md#bodies). Changed tests: 150 passed. Smoke test: 3 passed. The full suite is owed before the next push.
