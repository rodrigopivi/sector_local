# ENV_21 — Stabilize the leaf texture

Milestone: A2P
Depends on: QA_12
Priority: required
Owner: iris
Writes: src/gardens.ts, src/leafTexture.ts, assets/runtime/foliage, tools/check-leaf-texture.mjs, tests/leaf-texture.test.mjs, tasks/evidence/ENV_21
Blocked by: none

## Outcome

Address the [QA_12 leaf raster variation](../evidence/QA_12/README.md) before visual approval. Compare a deterministic texture with the current A reference at player height. Preserve the placement and silhouettes of trees. Coordinate any asset changes with ART_03.

## Acceptance

- [ ] Reproduce the earlier variants using the archived hashes and compare a stable texture with both. Confirm alpha edges, color and canopy coverage under matched dawn and rainy night conditions.
- [ ] Replay fresh WebGL 2 launches under both default and FX_05 timing with WebGPU controls. Report exact differences, build identity, cold bytes and frame cost. Keep the old evidence and equality checks intact.
- [ ] Check the integrated suite and document any remaining differences separately, including changes outside foliage. If the canvas is replaced, document the replacement asset hash and how to verify it.

## Evidence and handoff

Pending
