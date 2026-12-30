# SL_63 — The tune of a mission won

Milestone: B1
Depends on: SL_62
Priority: required
Owner: claude
Writes: src, assets, tests, tasks/evidence
Blocked by: none

## Outcome

The owner wants a short, pleasant and motivating sound that says that a mission was completed.

## Acceptance

- [x] The same original tune, under three seconds, is heard once when each of the five missions is won, and never after a loss.
- [x] It follows the volume of the game, stops in a pause and does not cover a voice.
- [x] Heard to start in the browser at the end of the missions. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- `assets/sounds/mission.m4a`: 2.7 s, 25 KB, an original phrase from `success.py`. The notes measured were in tune where the check could tell them apart.
- The robots of the five missions played each one to its victory on the desktop. The tune began exactly once in each (`tunes.mjs`), and not at all in a chase lost by time. 0 page errors.
- In mission 2 the tourist waits two seconds, so that the tune does not cover her.
- The browser was muted: the check sees that the file plays, not how it sounds. The owner heard the file once outside the game.
- Changed tests 221 pass, 0 fail. Smoke 3 of 3. The full suite has not run since SL_57.
- Not checked: a real phone, and the tune by touch.
