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

- [x] Reproduce the earlier variants using the archived hashes and compare a stable texture with both. Confirm alpha edges, color and canopy coverage under matched dawn and rainy night conditions.
- [x] Replay fresh WebGL 2 launches under both default and FX_05 timing with WebGPU controls. Report exact differences, build identity, cold bytes and frame cost. Keep the old evidence and equality checks intact.
- [x] Check the integrated suite and document any remaining differences separately, including changes outside foliage. If the canvas is replaced, document the replacement asset hash and how to verify it.

## Evidence and handoff

14 December 2026 · Iris aafeec4 integrated as 6adc6ec. [Full measurements and provenance](../evidence/ENV_21/README.md).

The fixed PNG matches the archived A image byte for byte. WebGL 2 retains A frames. Iris measured WebGPU changes up to 1/255 on 9–154 pixels per view and 46,936 extra cold bytes on her base. I reviewed the dawn and rainy Cathedral captures. Canopies and hedges retain their silhouettes. This accepts the leaf replacement only.

On combined main, npm test passed 61/61. node tools/check-leaf-texture.mjs and two fresh launches of its uploads mode verified file identity, orientation and exact A texels on WebGL 2 and WebGPU. Iris's six-launch replays distinguish foliage from intermittent rainy fountain changes. QA_13 follows up the latter. ART_03 owns the shared checksum manifest.
