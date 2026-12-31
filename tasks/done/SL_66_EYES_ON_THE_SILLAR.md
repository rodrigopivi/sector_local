# SL_66 — Mission 6: Eyes on the Sillar

Milestone: B1
Depends on: SL_65
Priority: required
Owner: claude
Writes: src, content, assets/voices, tests, tasks/evidence
Blocked by: none

## Outcome

The owner approved the mission with one rule of their own: a cartel member is known by a tattoo AND by a firearm. Toño, the off-duty policeman of mission 4, asks for help. The player goes up the portal, watches the sunny plaza through a scope, marks those who have both signs, and stops them one by one.

## Acceptance

- [x] Both signs can be seen through the scope, and each has to be seen before somebody can be marked. The tattoo is an invented drawing, not that of a real gang.
- [x] Some people have only one sign: a tattoo without a firearm, or a firearm without a tattoo. They must be left alone.
- [x] A hurt innocent, the end of the time, or too many misses loses the mission on the full screen, and it begins again from the start.
- [x] Winning saves the mission and gives the rifle and the way to the roofs. The replay gives nothing.
- [x] Toño speaks. Moderate violence: nobody bleeds. No flashes.
- [x] Played in the browser with keys and by simulated touch, won and lost. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

- `src/cities/arequipa/lookout/`: `rules.ts` (who has which sign, what is seen from which side, shots, escapes), `figures.ts` (forearm, tattoo, holster), `index.ts` (the mission). `gallery.ts` knows the way to the roof. Mission 5 now leads to Toño.
- `tasks/evidence/SL_66/play.mjs` learns who is of the cartel only from the signs on the screen. Won: Easy, Normal and Hard with keys, Easy and Normal by simulated touch. Lost: an innocent, an escape, too many misses (in English). It turns the sight by itself and knows where the people are, so it says little about how hard this is for a person.
- The easier escapes (slower, longer ways) came after the wins on Easy and Normal. Hard was won with them.
- The end of the time is checked in `tests/sl_66.test.mjs`, not played in the browser.
- `SL_57/play.mjs`: mission 5 won, then mission 6 offered and accepted.
- Found and fixed on the way: signs were read through the parapet; people stood on the lawns; who had no way out was gone at once. Bullets cannot reach a child of the crowd, though children still walk in the plaza.
- Changed tests 245 pass, 0 fail. Smoke 3 of 3, before the escapes were made easier. The full suite has not run since SL_57.
- Not checked: a real phone, and how hard the owner finds it.
