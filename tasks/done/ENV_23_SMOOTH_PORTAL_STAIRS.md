# ENV_23 — Smooth portal stairs and furnish galleries

Milestone: A3
Depends on: ENV_22
Priority: required
Owner: codex
Writes: src/portalStairs.ts, src/portales.ts, src/traversal.ts, src/follow.ts, src/plaza.ts, src/protagonist.ts, src/gait.ts, tests/portalStairs.test.mjs, tests/scenery.test.mjs, tasks/evidence/ENV_23
Blocked by: none

## Outcome

Stabilize stair rendering and movement in all three portals. Add matching upper seating with clear circulation.

## Acceptance

- [x] Inspect moving views and check smooth ascent and descent, transitions and stopping.
- [x] Verify seating, clear aisles and routes in all three buildings.

## Evidence and handoff

16 December 2026 • 40445c0 integrated as 6961cdf. [Clips, measurements and all three galleries](../evidence/ENV_23/README.md). Measured 8.5 mm peak frame rise at 60 Hz on the revised climb. Checked both renderers and verified bench collisions and clear access. Focused tests 52/52, npm test 206/206, python3 tests/test_dispatch.py 4/4, python3 tasks/check.py passed. ANIM_06 remains for terrain, sideways foot placement and stair landings.
