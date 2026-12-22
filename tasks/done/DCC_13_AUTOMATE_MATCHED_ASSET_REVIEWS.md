# DCC_13 — Automate matched asset reviews

Milestone: A3
Depends on: DCC_03, QA_28
Priority: optional
Owner: codex
Writes: tools/blender/review, tests/dcc_13.test.mjs, tasks/evidence/DCC_13
Blocked by: none

## Outcome

Give DCC_08 and QA_32 a repeatable control and candidate comparison in the production renderer.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Record revision, input hashes, quality, camera, lighting, weather, viewport, seed, actual backend and device. Keep control and candidate captures separate and never overwrite an accepted baseline.
- [x] Report compressed transfer, decoder cost, triangles, draws, textures, memory estimates, cold activation, frame tails and teardown. Test the pipeline on the asymmetric fixture before the portal exists.
- [x] Remove a view, mismatch a camera and truncate timing samples. Each must yield incomplete evidence. Include a manual critique field and distinguish physical devices from headless runs.

## Evidence and handoff

2026-12-22 • 5ff4848 and 50d26cf integrated at 510f5f6. [Evidence](../evidence/DCC_13/README.md). Headless Chrome matched 32 door pairs on both backends, 120 clean resource checks. Missing views, mismatched cameras and short samples rejected. 110/110 combined focused tests passed. Physical testing and in-city comparisons remain pending for adoption.
