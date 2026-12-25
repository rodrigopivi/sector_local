# QA_33 — End stuck browser tests

Milestone: A3
Depends on: none
Priority: optional
Owner: iris
Writes: tools/chrome.mjs, tools/capture.mjs, tools/startup-budget.mjs, tools/engine/profile/open.mjs, tests/qa_33.test.mjs, tests/capture.test.mjs, tests/core_24.test.mjs, tests/core_26.test.mjs, tests/core_31.test.mjs, tests/core_47.test.mjs, tests/debug.test.mjs, tests/gen_34.test.mjs, tests/plaza.test.mjs, tests/riding.integration.test.mjs, tests/shell.test.mjs, tests/startup-budget.test.mjs, tests/traversal.test.mjs, tasks/evidence/QA_33
Blocked by: none

## Outcome

On 25 December 2026 `tests/capture.test.mjs` waited 19 minutes for a Chrome that had started but never opened a page. The test has no time limit, so a full run could wait for ever. `tests/plaza.test.mjs` has the opposite fault: it gives up after 10 s, although a cold start alone takes up to 6 s and other tests run beside it.

## Acceptance

- [x] Every browser test ends by itself, with a message that says what it waited for, and closes its Chrome.
- [x] No limit is so short that a loaded machine fails. Say how each was chosen.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `a282710`. [Evidence](../evidence/QA_33/README.md). Unit tests 1356 pass, 7 skipped; browser tests 58 of 58.
