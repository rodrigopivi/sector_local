# ENV_47 — Extend Santa Catalina past the monastery

Milestone: A3
Depends on: REF_07
Priority: required
Owner: codex
Writes: src/santaCatalina, src/debug, tests/debug.test.mjs, src/main.ts, src/plaza.ts, src/traversal.ts, src/streets.ts, src/barriers.ts, src/lighting.ts, src/rain.ts, src/walk.ts, src/terraces.ts, src/tour.ts, src/fixtureLight.ts, src/streetFacade.ts, tests/santaCatalina.test.mjs, tests/passage.test.mjs, tests/barriers.test.mjs, tests/streets.test.mjs, tests/traversal.test.mjs, tests/cathedralLoop.test.mjs, tests/streetJoins.test.mjs, tests/rain.test.mjs, tools/cathedralLoop.mjs, tasks/evidence/ENV_47
Blocked by: none

## Outcome

Build the outdoor [Santa Catalina route](../SANTA_CATALINA.md).

## Acceptance

- [x] Walk from the passage past both Zela arms and back with graded ground and closed boundaries.
- [x] Build distinct street fronts, visitor gate, church, tower, dome and perimeter using the local kit.
- [x] Verify rain, movement, matched views and build cost alongside San Francisco.

## Evidence and handoff

2026-12-18 • 68ec956 • [Review and captures](../evidence/ENV_47/README.md). Added 374 m from the west passage, graded sidewalks, staggered arms, monastery exterior, rain, lighting and two development shortcuts. npm test 447/447. Headless Chrome WebGPU and WebGL 2. No phone measurements or new traffic routes.
