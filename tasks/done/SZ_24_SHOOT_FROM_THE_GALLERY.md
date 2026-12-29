# SZ_24 — Shoot the pigeons from the gallery

Milestone: A3
Depends on: SZ_23
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/gallery.ts, src/cities/arequipa/pellets.ts, src/cities/arequipa/flock.ts, src/cities/arequipa/sightlines.ts, src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, src/cities/arequipa/waypoint.ts, src/airRifle.ts, src/aimCamera.ts, src/walk.ts, src/pigeons.ts, src/style.css, src/feathers.ts, content/scenarios/arequipa.json, content/cities/arequipa/profiles/campaign.json, GAME_DESIGN_PLAN.md, tests/sz_16.test.mjs, tests/sz_18.test.mjs, tests/sz_19.test.mjs, tests/sz_21.test.mjs, tests/sz_22.test.mjs, tests/sz_23.test.mjs, tests/sz_24.test.mjs, tests/pigeons.test.mjs, tasks/evidence/SZ_24
Blocked by: none

## Outcome

Rodrigo played M01 on 29 December 2026 and found the rifle too simple. The player should shoot the pigeons from the second floor of the Portales. Rebuild Operation Clean Plaza as a small sniper mission: take the job, climb to the gallery of the Portal de la Municipalidad and clear the four flocks through a scope, one pellet at a time.

A bird that is hit drops in a puff of feathers, without blood. Rodrigo was offered this or birds that only flee, and said to proceed with the suggestion.

## Acceptance

- [x] A marker leads from the administrator to the stairs and to a firing position on the gallery. The balustrade and arches leave all four flocks in view.
- [x] Each shot is one pellet with flight time and drop, recoil, sound, a visible impact and a reload. The scope zooms and sways, and holding the breath steadies it for a while.
- [x] Birds react to shots, fly off and settle again. The mission has a time limit, shows shots, hits and time at the end, and can be failed and repeated.
- [x] A pellet that strikes near people costs the clean bonus. The unlock and save format stay valid, also for players who finished the older version.
- [x] Play it from start to end with keyboard and mouse and with touch, on WebGPU and WebGL 2. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Played from offer to result with real input: keyboard and mouse on WebGPU, touch on WebGL 2, plus a run that fails, repeats at the railing and leaves without saving. Pictures, script and limits are in [the evidence](../evidence/SZ_24/README.md).

- `pellets.ts` holds the flight and what a pellet strikes, `gallery.ts` the way up, `flock.ts` the rules and the places of the flocks. Three birds per flock and 180 s are `rules`.
- The stages, events and save format of M01 are unchanged. A test loads a save of the older version.
- The silencer switch and the patrol are gone. The rifle is always silenced, and the clean bonus depends only on scaring nobody.
- Still to judge by a person: difficulty, sounds and a real phone.
