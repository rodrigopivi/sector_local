# ENV_58 — Mercaderes shop window displays

Milestone: A3
Depends on: ENV_56, ENV_57, QA_22
Priority: required
Owner: iris
Writes: src/mercaderes/frontages.ts, src/mercaderes/displays.ts, tests/mercaderesDisplays.test.mjs, tasks/evidence/ENV_58
Blocked by: none

## Outcome

Make neighboring Mercaderes shop windows distinguishable at walking height. Start with the repeated stock and shelving in shops() identified in the ENV_56 review. Use references/mercaderes and the existing StreetBatch materials. Keep interpretations provisional.

## Acceptance

- [x] Use at least three deterministic display arrangements with distinct silhouettes, spacing, scale and depth. Keep shuttered bays, doors, transoms, existing signs, sightlines and night lighting intact. No new downloads or additional draw calls.
- [x] Keep goods within existing recesses. Preserve exports, parcel geometry, collisions, routes and shared materials. Add focused tests for variation, repeatability and bounds.
- [x] Compare matched day and rainy night views at pedestrian height and obliquely on WebGPU and WebGL 2. Record reference critique, clipping, draw calls, triangles, build bytes and frame cost. Run focused checks, npm test and scope checks.

## Evidence and handoff

2026-12-20 • Iris b7f7744, merged a2b6fcb. [Evidence and matched captures](../evidence/ENV_58/README.md). Six seeded trades in 21 windows. Daytime knitwear and books now have separate silhouettes. The hanging textile reads at rainy night, though small goods remain dark against bright backing. Eight meshes, two materials, 339,190 of 340,000 triangles. No additional display draws. The wet reflection pass varied with capture order even with stock disabled. Headless only.

Combined build passed (31 files, 27,343,795 bytes). Mercaderes 30/30. Parallel npm test passed 541/543. The WebGPU debug overlay timed out waiting for frames and bicycle timing exceeded its threshold. Both passed serial reruns unchanged. Iris also reproduced the bicycle failure on base. Scope and whitespace checks passed. GEN_02 will capture the integrated pilot reference while CORE_18 remains deferred.
