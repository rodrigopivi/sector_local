# SL_65 — Voices of the deliveries

Milestone: B1
Depends on: SL_64
Priority: required
Owner: claude
Writes: src, assets/voices, tests, tasks/evidence
Blocked by: none

## Outcome

The owner wants voices in mission 4 too. The courier, the four clients and the police speak. The player stays silent until the owner chooses a voice for them.

## Acceptance

- [x] The offer, both lines of each client, the shout and the arrest are heard, one voice for each person, while the words are on the card. The courier also speaks in mission 5.
- [x] A meeting waits for the words to end, unless the player goes on. A voice stops for a pause and for the next line.
- [x] Played in the browser to the end, and an arrest too. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- Recordings: `cast.py`; the takes are named in `assets/voices/README.md`. A speech recogniser wrote the words down; it heard "preguntas" for "preguntes" in the offer.
- `voices.follow()` keeps the voice to the line on the screen. A meeting waits for the voice, up to 20 s for one line.
- `tasks/evidence/SL_40/play.mjs` on Easy with keys: all four deliveries, and all eight lines of the clients heard to their end, none over another. `SL_49/arrest.mjs`: three arrests, shout and order heard. `SL_57/play.mjs`: mission 5 won, the courier heard until accepted. By simulated touch only the first delivery. 0 page errors.
- The pause and English use the shared code of `voices.ts` and were not played here.
- Changed tests 230 pass, 0 fail. Smoke 3 of 3. The full suite has not run since SL_57.
- The player has no voice yet. Not checked: a real phone, and how the owner likes these recordings.
