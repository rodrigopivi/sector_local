# ENV_40 — Grade the Cathedral, passage and San Francisco approaches

Milestone: A3
Depends on: ENV_36
Priority: required
Owner: codex
Writes: tests/barriers.test.mjs, tests/sharedPlaza.test.mjs, src/tour.ts, src/rain.ts, src/barriers.ts, src/follow.ts, src/elevations.ts, src/terraces.ts, src/plaza.ts, src/passageLayout.ts, src/passageDining.ts, src/streets.ts, src/traversal.ts, src/pedestrians.ts, src/progression/config.ts, src/progression/README.md, src/sanFrancisco/contracts.ts, src/sanFrancisco/route.ts, src/sanFrancisco/church.ts, src/sanFrancisco/layout.ts, tests/elevations.test.mjs, tests/footPlant.test.mjs, tests/sanFranciscoChurch.test.mjs, tests/sanFranciscoRoute.test.mjs, tests/pedestrians.test.mjs, tests/passage.test.mjs, tests/progression.test.mjs, tests/traversal.test.mjs, tasks/evidence/ENV_40
Blocked by: none

## Outcome

Use the owner's uneven_floor photos to model sloping streets and level church terraces before ENV_37. Treat elevations as adjustable estimates.

## Acceptance

- [x] Cathedral front, unequal side flights and level nave agree with player and resident heights.
- [x] Grade the passage with two short flights, landing and sloped bypass. Keep street joins and dining grounded.
- [x] Carry the grade to Zela and provide wrapping stairs and an accessible approach at the shared park edge. Check movement and matched views.

## Evidence and handoff

18 December 2026 • 34fd2d2 integrated at 184c3a4. npm test 367/367. Production build matched the worker byte for byte. Combined route and movement checks 95/95 including the final counts for the exposed flights. Scope and board passed. Headless WebGPU and WebGL 2. [Photo interpretation, matched views, provisional heights and integration notes](../evidence/ENV_40/README.md).
