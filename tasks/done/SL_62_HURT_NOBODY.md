# SL_62 — Hurt nobody

Milestone: B1
Depends on: SL_61
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, assets/voices, tests, tasks/evidence/SL_62
Blocked by: none

## Outcome

The owner wants the administrator to warn the player at the start of mission 1: be very careful not to hurt anybody, or there will be trouble.

## Acceptance

- [x] She says so aloud and on the card, in both languages, with one voice for her three lines.
- [x] The card still fits on a phone.
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- Her three lines were recorded together again (`cast.py`, take 68). A speech recogniser wrote every word down correctly.
- The rule about a miss and the line of the reward are shorter, so that the offer fits on a phone of 844 x 390 (`phone-1-offer.jpg`).
- `tasks/evidence/SL_26/play.mjs` played from the offer to mission 2 with keys. By simulated touch only the offer and the way up. 0 page errors.
- Changed tests 215 pass, 0 fail, after `tests/sl_52.test.mjs` followed the shorter wording. Smoke 3 of 3. The full suite has not run since SL_57.
- Not checked: a real phone.
