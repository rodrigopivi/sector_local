# DCC_04 — Bake and compress architectural materials

Milestone: A3
Depends on: DCC_03, ART_05
Priority: optional
Owner: unassigned
Writes: tools/blender/baking, assets-source/blender/materials, tests/dcc_04.test.mjs, tasks/evidence/DCC_04
Blocked by: none

## Outcome

Produce a reusable sillar, timber and iron sample for the portal under changing light.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Bake tangent-space normals from sculpted relief. Verify UV seams, padding, tangent handedness, base color space and scalar channels. Keep direct light, wetness and deep shadows out of albedo.
- [ ] Compare local compressed textures with a baseline. Report download and decode cost, mip behavior, GPU memory and shared material count at Low and High. Include any required local transcoder.
- [ ] Inspect matched dry sunrise and wet night close-ups at oblique angles. Check carving, grout continuity, roof shelter and compatibility with existing stone shading. Archive texture rights and recipes.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_04/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
