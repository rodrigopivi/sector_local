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

- [ ] Use at least three deterministic display arrangements with distinct silhouettes, spacing, scale and depth. Keep shuttered bays, doors, transoms, existing signs, sightlines and night lighting intact. No new downloads or additional draw calls.
- [ ] Keep goods within existing recesses. Preserve exports, parcel geometry, collisions, routes and shared materials. Add focused tests for variation, repeatability and bounds.
- [ ] Compare matched day and rainy night views at pedestrian height and obliquely on WebGPU and WebGL 2. Record reference critique, clipping, draw calls, triangles, build bytes and frame cost. Run focused checks, npm test and scope checks.

## Evidence and handoff

Coordinator codex owns integration after CORE_18 baseline capture. Keep measurements in the isolated checkout and coordinate browser runs to avoid concurrent performance sampling. Return the tested branch commit and proposed evidence line. No board edits, merge or push.
