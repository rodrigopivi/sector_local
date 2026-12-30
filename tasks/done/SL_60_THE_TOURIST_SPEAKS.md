# SL_60 — The tourist speaks

Milestone: B1
Depends on: SL_59
Priority: required
Owner: claude
Writes: src, assets/voices, tests, tasks/evidence/SL_20, tasks/evidence/SL_60
Blocked by: none

## Outcome

The owner played mission 2 and missed the voice of the woman. She gets the voice of the trial that the owner accepted.

## Acceptance

- [x] She is heard when she asks for help, when the bag is taken, and when she thanks the player. All three share one voice, and the words are on the screen.
- [x] A voice stops when the player goes on, leaves or pauses.
- [x] Played to the end with keys and by simulated touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- While this card was open the owner asked for a time limit too. Seconds from the moment he runs: Easy 75, Normal 60, Hard 55. Simulated good runners need 23, 46 and 48 at most, and somebody on Easy who never sprints needs 45 (`tests/sl_20.test.mjs`). The clock stands still once he is held. When it ends, or when he gets away, the whole screen says PERDISTE and the mission begins again with the tourist.
- `tasks/evidence/SL_20/play.mjs`: won on Normal with keys with 14 s left (just before the shout got its line on the card), lost by time with keys (LOSE=time), and by touch on Easy lost by standing still, then won. 0 page errors. Hard was only simulated.
- Her three lines are one recording (`cast.py`, `slice.py`). A speech recogniser wrote the words down correctly. The owner has not heard these recordings yet, only the trial.
- Changed tests 215 pass, 0 fail. Smoke 3 of 3. The full suite has not run since SL_57.
- Not checked: a real phone.
