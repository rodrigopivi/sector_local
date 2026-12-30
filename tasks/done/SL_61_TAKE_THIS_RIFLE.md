# SL_61 — Take this rifle

Milestone: B1
Depends on: SL_60
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, assets/voices, tests, tasks/evidence/SL_61
Blocked by: none

## Outcome

The owner wants the administrator to say explicitly at the start of mission 1: take this rifle, we need you to help us clear the plaza of pigeons.

## Acceptance

- [x] She says so aloud and on the card, in both languages. Her three lines still share one voice.
- [x] The reward agrees with it: the player keeps the rifle, and gets cash.
- [x] Played to the end. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- The owner also asked for a greeting, so the offer begins with «Hola». Her three lines were recorded together again (`cast.py`, take 55), and a speech recogniser wrote every word down correctly.
- `tasks/evidence/SL_26/play.mjs`: played from the offer to mission 2 with keys. By simulated touch only the offer and the way up were played this time; SL_59 played the rest. 0 page errors.
- The button says «Tomar el rifle», and the reward says that the player keeps it.
- Changed tests 215 pass, 0 fail. Smoke 3 of 3. The full suite has not run since SL_57.
- Not checked: a real phone, and how the owner likes this recording.
