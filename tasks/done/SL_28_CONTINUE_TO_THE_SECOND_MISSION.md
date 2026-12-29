# SL_28 — Continue to the second mission

Milestone: A3
Depends on: SL_27
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, tasks/evidence/SL_28
Blocked by: none

## Outcome

On 29 December 2026 Rodrigo finished the pigeons and the same mission began again. With both missions in the save, the page falls back to M01, and Continue only loads the page again.

## Acceptance

- [x] Continue after M01 always leads to M02, on a first game and when both missions are already complete.
- [x] Seen in the game from the last pigeon to the card of M02, in both cases. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Reproduced, corrected and seen in the game with none, one and both missions in the save. [Evidence](../evidence/SL_28/README.md). Changed tests: 138 passed, 1 skipped. Smoke test passed. The full suite is owed before the next push.
