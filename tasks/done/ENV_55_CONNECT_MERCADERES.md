# ENV_55 — Connect Mercaderes through to Colón

Milestone: A3
Depends on: ENV_54
Priority: required
Owner: codex
Writes: src/mercaderes/route.ts, src/mercaderes/build.ts, src/barriers.ts, src/rain.ts, src/traversal.ts, src/walk.ts, src/fixtureLight.ts, tests/traversal.test.mjs, tests/barriers.test.mjs, tests/mercaderes.test.mjs, tasks/evidence/ENV_55, src/streets.ts, tests/cathedralLoop.test.mjs
Blocked by: none

## Outcome

Extend the playable route and keep the terminal view open beyond a credible boundary. Follow the [Mercaderes plan](../MERCADERES.md).

## Acceptance

- [x] Remove the temporary closure and check all crossings, side returns and potential gallery entrances.
- [x] Respect the separate cycle axis. Agree routing with the bicycle owner and verify clearance.
- [x] Check distant ground, weather, camera, collision and names from both directions.
- [x] Keep the terminal closure before the Colón road axis. Count three south-side corridor locations and leave unverified access closed.

## Evidence and handoff

2026-12-19 • 6cb4f1e • [Checks, timings and views](../evidence/ENV_55/README.md). Four blocks, six arms, three closed galleries, Colón boundary. Existing CORE_13 routing retained, no new parking or routing. Verified crossing both directions with bicycle physics. Production build and full suite passed 521/521 with four concurrent files. Headless WebGPU and WebGL 2 only. First westward WebGL turn can hitch on both maps. Next ENV_56.
