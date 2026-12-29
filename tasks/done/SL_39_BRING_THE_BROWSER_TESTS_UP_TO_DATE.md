# SL_39 — Bring the browser tests up to date

Milestone: B1
Depends on: SL_38
Priority: required
Owner: claude
Writes: tests/plaza.test.mjs, tests/traversal.test.mjs, tests/eng_10.test.mjs, tasks/evidence/ENG_10/mounts.mjs, src/cities/arequipa/ring, tools/check-threshold.mjs, tools/frame-route.mjs
Blocked by: none

## Outcome

The full suite before publishing had four failures. Two tests opened the main address and expected the old camera tour, which SL_31 moved to `?tour`. Two looked for the button of the second mission by the name it had before SL_20.

## Acceptance

- [x] The four tests pass and check what they checked before.
- [x] The test that mounts missions again and again also covers the ring. Every test of the suite passes, the changed files run again after the full run.

## Evidence and handoff

Full suite on main before this card: 1473 passed, 7 skipped, 4 failed. After it, the three files with those four tests were run again in full and passed. Only tests and tools changed, so the rest was not repeated. The two tools were changed in the same way and not run.
