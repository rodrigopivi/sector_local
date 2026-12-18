# ENV_38 — Integrate and light the complete district

Milestone: A3
Depends on: ENV_34, ENV_35, ENV_36, ENV_37
Priority: required
Owner: codex
Writes: src/sanFrancisco/route.ts, src/sanFrancisco/frontages.ts, src/sanFrancisco/park.ts, src/sanFrancisco/furniture.ts, src/plaza.ts, src/streets.ts, src/traversal.ts, src/follow.ts, src/lighting.ts, src/fixtureLight.ts, src/rain.ts, src/rainVisibility.ts, tests/sanFranciscoIntegration.test.mjs, tests/sharedPlaza.test.mjs, tests/footPlant.test.mjs, tasks/evidence/ENV_38
Blocked by: none

## Outcome

Replace temporary masses with the four completed builders. Extend warm fixture lighting along the route and into the park. Join paving, collision, camera, lights, wet surfaces and visibility across the entire walk. Publish the final path and seat inventory for ART_18.

Follow the [route plan, reference ledger and review protocol](../SAN_FRANCISCO.md).

## Acceptance

- [x] Test every curb, planter edge, church step, closed door, fence and park entrance against rendered positions. Keep camera and feet clear during jumps, turns and sprinting.
- [x] Compare dry afternoon, wet dusk and rainy night along all three blocks and in the park. Check readable night faces, warm lamps, drainage and shadows. Keep nave rain exclusion and existing plaza views intact.
- [x] Check distant silhouette, culling, first-view stalls and memory on both renderers. Batch by block and simplify distant detail where needed. Verify no exposed backdrop or flashing at transitions.

## Evidence and handoff

18 December 2026 • 69421fb. All four builders connected, 19 light anchors, paths and six seats. Production startup passed 4/4. Serial suite 380/381, intermittent Caminar message assertion passed on isolated retry. All 16 plaza and traversal checks passed separately. Cold WebGL startup varied. Retest on physical devices in QA_20. [Evidence and limits](../evidence/ENV_38/README.md).
