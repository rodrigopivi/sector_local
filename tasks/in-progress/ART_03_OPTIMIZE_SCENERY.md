# ART_03 — Optimize scenery

Milestone: A2P
Depends on: QA_09, FX_04, QA_10, ENV_14, ENV_15, ENV_16, ENV_17, ENV_18, ENV_19, ENV_20, CORE_06, FX_05
Priority: required
Owner: codex
Writes: src/streets.ts, tests/streets.test.mjs, src/surface.ts, src/textureLoader.ts, src/plaza.ts, src/portales.ts, src/arcadeFinish.ts, src/main.ts, src/renderer.ts, src/terrainGeometry.ts, src/skyline.ts, src/stone.ts, src/rain.ts, src/sunrise.ts, src/tour.ts, src/quality.ts, assets/runtime/scenery, assets/README.md, assets/SHA256SUMS, tools/bake-scenery.mjs, tools/check-scenery.mjs, tests/scenery.test.mjs, tasks/evidence/ART_03
Blocked by: none

## Outcome

Bake KTX2 and meshopt or Draco assets. Use instancing, LODs and frustum culling. Separate startup and streamed bundles.

## Acceptance

- [ ] Record transfer sizes, draw calls and frame costs before and after along the same route.
- [ ] Inspect Low and High captures for visible seams and disappearing arches. Defer continuous motion and hardware inspection to QA_18.
- [ ] Compare the enhanced and optimized scene on matched routes and measure cold transfer through control against 30 MB. Preserve historical evidence for QA_18.
- [ ] Include dry and wet night, organ and fountain in regression captures. Check landmark visibility. Confirm actual puzzle readability in QA_05 after implementation.
- [ ] Rerun [QA_10](../evidence/QA_10/integration.md) on the optimized build. Compare the three cobblestone maps first, checking near-field detail, seams and wet reflections before adopting a smaller format. Record which assets stream after first control and verify a dry start.

## Evidence and handoff

The [paving, culling, floor LOD and indexed geometry passes](../evidence/ART_03/README.md) are integrated through 4def998. Review side-street stone and window depth against photo 34 within current draw batches. Compare the optimized Municipal gallery against photo 20, improving the shaded floor and stone light response within existing draw batches. Retain matched evidence for QA_03. Physical devices and the original ART_02 executable remain unavailable.
