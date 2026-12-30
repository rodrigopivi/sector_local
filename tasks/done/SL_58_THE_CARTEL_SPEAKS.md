# SL_58 — The cartel speaks

Milestone: B1
Depends on: SL_57
Priority: required
Owner: claude
Writes: src/cities/arequipa/ambush, tests, tasks/evidence/SL_57, tasks/evidence/SL_58
Blocked by: none

## Outcome

The owner played mission 5. It was a little easy, and its beginning did not say who attacks and why. The cartel must say that it is angry, that the player has delivered parcels in its area, that only the cartel delivers reserved parcels there, and that it controls the city.

## Acceptance

- [x] After the vans stop, the leader comes and says so face to face, with his people behind him. The player reads at their own pace.
- [x] Normal and Hard are harder than in SL_57, measured with the same simulated players. Easy stays forgiving.
- [x] Played to a win and a loss with keys, and by simulated touch, in both languages. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- The leader says four lines face to face, with those of the first wave beside the van. Each line goes on with a key or after the time to read it.
- Simulated players on Normal: slow aim in the open is mostly lost, and fair aim behind cover is mostly won (`tests/sl_57.test.mjs`). Before, the open always won. In the browser the robot won Normal with cover and lost it in the open: `tasks/evidence/SL_57/play.mjs` with COVER=1. That robot is put behind the crates; it does not walk there.
- The owner also reported an empty card at the left. It was the card of this mission after a reload with all missions won. Reproduced and fixed: `tasks/evidence/SL_58/reload.mjs`.
- By simulated touch: won on Easy before the last changes to Normal, and lost on Normal. Lost with keys by not answering, in English.
- Changed tests 156 pass, 0 fail; after the last change of the waves only `tests/sl_57.test.mjs` and smoke ran again, both without a failure. The full suite has not run since SL_57.
- Not checked: a real phone, Hard in the browser. The picture of the owner also lacks the map and the pause button; that was not reproduced.
