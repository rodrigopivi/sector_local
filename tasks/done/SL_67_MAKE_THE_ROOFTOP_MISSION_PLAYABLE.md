# SL_67 — Make the rooftop mission playable

Milestone: B1
Depends on: SL_66
Priority: required
Owner: claude
Writes: src, assets/voices, tests, tasks/evidence
Blocked by: none

## Outcome

The owner could not play mission 6: the rifle stayed locked until everybody was found, and nothing said how to bring the sight closer. They also want the tattoo on the neck.

## Acceptance

- [x] Everybody of the cartel has to be found before the first shot, which the owner confirmed. Toño says it aloud, and a locked rifle says why it does not fire.
- [x] The tattoo is on the neck, and can be seen through the scope. The words and the voice of Toño say so.
- [x] The card before the mission and the view through the scope say how to aim, come closer and fire. Keys come closer too, for who has no wheel.
- [x] Played in the browser with keys and by touch, also trying to shoot too early. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- The owner first said the rifle did not fire, then agreed that all must be found first, as long as Toño says it. They also saw people with both signs who were not marked.
- `rules.ts`: a sign is now learnt from the front and from behind too, at a wider view, with the cross up to 1.1 m away, in a quarter to half a second. Before, somebody seen from the front never counted. More misses are allowed: 8, 5 and 3.
- `aimCamera.ts`, `walk.ts`: X comes closer behind any scope, in two steps in this mission. The buttons say Acercar and Alejar.
- `figures.ts`: tattoo on the left of the neck, gun closer to the hip. `closeup.mjs` shows everybody from each side. Long jackets, collars and loose hair are not used here.
- Voice: `cast.py`, `tono8`, take 4. A speech recogniser wrote down the exact words.
- `play.mjs`: won on Normal and Hard with keys, and Easy by simulated touch, also trying to shoot too early. Lost by an innocent, in English. 0 page errors. Losing by an escape, by misses and by the time was not played again here; the rules tests cover them.
- After those games only the height of the panel of signs on phones changed; no new picture was taken of it.
- Changed tests 368 pass, 0 fail. Smoke passes. The full suite has not run since this change. Not checked: a real phone.
