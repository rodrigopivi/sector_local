# SL_64 — Don Beto speaks

Milestone: B1
Depends on: SL_63
Priority: required
Owner: claude
Writes: src, assets/voices, tests, tasks/evidence
Blocked by: none

## Outcome

The owner went into the café of mission 3 and missed the voice of don Beto. He gets the voice of the trial that the owner accepted.

## Acceptance

- [x] His three lines are heard, one voice for all, each while its words are on the card.
- [x] A line stops when the player goes on, says no, walks away, or pauses.
- [x] Played in the browser with keys and by simulated touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- One recording for his three lines (`cast.py`, take 4), cut with `SL_60/slice.py`. A speech recogniser wrote the words down correctly.
- `tasks/evidence/SL_53/way.mjs` visits the café with keys and by simulated touch: each line is heard with its card, the one before stops, all is silent in the pause and in the card of the moves. In English nothing is played. 0 page errors.
- Saying no and walking away in the middle of a line use the same rule, but were not played.
- Changed tests 222 pass, 0 fail. Smoke 3 of 3. The full suite has not run since SL_57.
- Not checked: a real phone, and how the owner likes this recording.
