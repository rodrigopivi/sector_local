# DCC_04 — Bake and compress architectural materials

Milestone: A3
Depends on: DCC_03, ART_05
Priority: optional
Owner: codex
Writes: tools/blender/baking, assets-source/blender/materials, tests/dcc_04.test.mjs, tasks/evidence/DCC_04
Blocked by: none

## Outcome

Produce a reusable sillar, timber and iron sample for the portal under changing light.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Bake tangent-space normals from sculpted relief. Verify UV seams, padding, tangent handedness, base color space and scalar channels. Keep direct light, wetness and deep shadows out of albedo.
- [x] Compare local compressed textures with a baseline. Report download and decode cost, mip behavior, GPU memory and shared material count at Low and High. Include any required local transcoder.
- [x] Inspect matched dry sunrise and wet night close-ups at oblique angles. Check carving, grout continuity, roof shelter and compatibility with existing stone shading. Archive texture rights and recipes.

## Evidence and handoff

2026-12-22 • 924a115 integrated at ae11c60. [Evidence](../evidence/DCC_04/README.md). Three shared materials, 32 standalone captures on WebGPU and WebGL 2, wet shelter and seam checks. 89/89 combined focused checks passed. No runtime changes. DCC_08 will verify the actual portal.
