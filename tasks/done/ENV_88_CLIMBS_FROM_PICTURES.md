# ENV_88 — Ugarte, Moral and San Agustín down to La Marina, after pictures

Milestone: A3
Depends on: ENV_87, CORE_36
Priority: optional
Owner: iris
Writes: src/bolivar, src/marina, src/chili, src/plaza.ts, src/rain.ts, src/traversal.ts, src/walk.ts, src/rideControl.ts, src/blocks.ts, src/debug, src/fixtureLight.ts, src/sanFrancisco/traffic.ts, README.md, tests/env_87.test.mjs, tests/env_88.test.mjs, tests/env_86.test.mjs, tests/env_85.test.mjs, tests/env_84.test.mjs, tests/env_83.test.mjs, tests/env_82.test.mjs, tests/env_81.test.mjs, tests/art_22.test.mjs, tests/art_30.test.mjs, tests/debug.test.mjs, tests/facades.test.mjs, tests/sanFranciscoTraffic.test.mjs, tasks/evidence/ENV_88
Blocked by: none

## Outcome

Rodrigo gave pictures of the three climbs on 23 December 2026. The streets get their kind of fronts, a concrete road, yellow kerbs, sidewalks that climb in steps, a steep upper and a gentle lower part, and the service station on the corner of San Agustín and La Marina. The pictures are looked at only. No name, logo, graffiti or mural is copied.

## Acceptance

- [x] Walk the road and both sidewalks of each climb in both directions. Ride the roads. Residents use the steps.
- [x] The service station can be entered on foot, and nobody leaves the open ground.
- [x] Day, night and rain on both renderers.
- [x] Report start-up time, memory and triangles against ENV_87.
- [x] The switch `?marinasur=off` still gives the map before ENV_87.

## Evidence and handoff

Tested revision `cafab6c`, last test change and evidence `2958cb2`. See [the evidence](../evidence/ENV_88/README.md). Rodrigo tried it on 23 December 2026: good enough to merge, with improvements round La Marina to follow later. Open: memory on phones, lamps on La Marina, the wait before the first rain, and one repeat of the riding test on a quiet Mac.
