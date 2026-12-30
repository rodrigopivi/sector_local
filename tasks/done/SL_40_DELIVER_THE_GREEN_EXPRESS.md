# SL_40 — Deliver the Green Express

Milestone: B1
Depends on: SL_39, VEH_06
Priority: required
Owner: claude
Writes: src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, src/cities/arequipa/express, src/cities/arequipa/ring/index.ts, src/cities/arequipa/minimap.ts, src/cities/arequipa/minimap.css, src/cities/arequipa/start.ts, src/walk.ts, src/rideControl.ts, src/lighting.ts, tests/sl_17.test.mjs, tests/sl_18.test.mjs, tests/sl_20.test.mjs, tests/sl_30.test.mjs, tests/sl_33.test.mjs, tests/sl_40.test.mjs, tests/eng_10.test.mjs, tasks/evidence/SL_40, tasks/evidence/ENG_10
Blocked by: none

## Outcome

Rodrigo approved mission 4. At dusk somebody in the plaza hands over a backpack with four packages. The player takes them to four clients, one at a time and against the clock, on foot or by bicycle. The serenos patrol the way, and the ground shows what each one watches. The last client tells the first rumour of the story.

## Acceptance

- [x] The mission follows M03 without a new load or a jump. The card explains it in Spanish and English.
- [x] Whoever enters a watched area is chased, and escapes by distance or out of sight. Walls stop the view.
- [x] Caught or late, only that delivery is repeated. Easy has more time and fewer serenos.
- [x] The bicycle works during the mission, and comes back with the player on a repeat.
- [x] The prize is cash and the radar, which shows the patrols on the minimap. The mark goes away at the end.
- [x] Played with real keys on both renderers and with touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Played to the end with real keys on foot and by bicycle, and with touch at phone size, on both renderers. [Evidence](../evidence/SL_40/README.md). Changed tests: 235 passed. Smoke test: 3 passed. ENG_10: 7 passed. The full suite is owed before the next push. Phones were not measured. The radar shows on a replay and in later missions, because the serenos are out only during the mission.
