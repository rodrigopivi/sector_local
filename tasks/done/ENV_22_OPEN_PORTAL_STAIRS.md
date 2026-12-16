# ENV_22 — Open portal stairs

Milestone: A3
Depends on: ENV_17, ANIM_04
Priority: required
Owner: codex
Writes: src/portalStairs.ts, src/arcadeBuilding.ts, src/portales.ts, src/traversal.ts, src/follow.ts, tests/portalStairs.test.mjs, tests/traversal.test.mjs, tasks/evidence/ENV_22, README.md
Blocked by: none

## Outcome

Give each portal one continuous staircase connecting the covered walk, second-floor gallery and roof. Locations are provisional.

## Acceptance

- [x] Walk up and down all three buildings, including the upper galleries and guarded roofs.
- [x] Check openings, headroom, camera clearance, edges, alternate bay counts, rendering and regression costs.

## Evidence and handoff

16 December 2026 • d1b0a3a and 9c9fd17 integrated through ed28867. [Route, screenshots, critique and costs](../evidence/ENV_22/README.md). All three portals passed geometry, traversal and guard checks. Replayed Municipal on WebGPU and WebGL2. npm test 202/202, python3 tests/test_dispatch.py 4/4, python3 tasks/check.py passed. Stair layouts are provisional. Check individual shoe placement in ANIM_06.
