# SL_59 — The administrator thanks you, aloud

Milestone: B1
Depends on: SL_58
Priority: required
Owner: claude
Writes: src, assets, tests, tasks/evidence/SL_26, tasks/evidence/SL_59
Blocked by: none

## Outcome

The owner wants somebody to speak at the end of mission 1: thanks for the help with the pigeons, here is your reward, there are many pickpockets in the plaza lately, go and help a tourist. The owner also heard the trial voices and accepted them. This is the first dialogue with a voice.

## Acceptance

- [x] After the last pigeon a mark leads back down to the administrator. She thanks the player, gives the reward and sends them to the tourist. Mission 2 follows.
- [x] She is a woman of about 60 in look, text and voice. Her offer and her thanks have one voice. The text stays on the screen, and English shows text only.
- [x] The voice stops when the player goes on, leaves or pauses. It has its own volume. The city is quieter meanwhile. Without the audio file the mission still works.
- [x] Played to the end with keys and by simulated touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- `tasks/evidence/SL_26/play.mjs` now plays to the new ending: with keys, by simulated touch, after a loss, and with nobody pressing a key (WAIT=1). The mark led down the stairs each time and mission 2 followed. In the pause the voice stood still, then went on from there. 0 page errors.
- The voice has one recording for all three lines (`admin.py`, `cut.py`). A speech recogniser wrote down every word correctly (`check.py`). Nobody has judged the accent of this voice yet: the owner heard only the three trial voices.
- `src/voices.ts` plays the lines. The pause menu has a volume for voices. English shows text only.
- Changed tests 243 pass, 0 fail. Smoke 3 of 3. The full suite has not run since SL_57.
- Not checked: a real phone. English in the browser: only the unit test and the texts.
