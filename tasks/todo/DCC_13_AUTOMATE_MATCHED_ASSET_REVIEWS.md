# DCC_13 — Automate matched asset reviews

Milestone: A3
Depends on: DCC_03, QA_28
Priority: optional
Owner: unassigned
Writes: tools/blender/review, tests/dcc_13.test.mjs, tasks/evidence/DCC_13
Blocked by: none

## Outcome

Give DCC_08 and QA_32 a repeatable control and candidate comparison in the production renderer.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Record revision, input hashes, quality, camera, lighting, weather, viewport, seed, actual backend and device. Keep control and candidate captures separate and never overwrite an accepted baseline.
- [ ] Report compressed transfer, decoder cost, triangles, draws, textures, memory estimates, cold activation, frame tails and teardown. Test the pipeline on the asymmetric fixture before the portal exists.
- [ ] Remove a view, mismatch a camera and truncate timing samples. Each must yield incomplete evidence. Include a manual critique field and distinguish physical devices from headless runs.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_13/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
