# DCC_03 — Export and validate GLB assets

Milestone: A3
Depends on: DCC_01, DCC_02
Priority: optional
Owner: codex
Writes: tools/blender/export, tests/dcc_03.test.mjs, tasks/evidence/DCC_03
Blocked by: none

## Outcome

Build a repeatable headless export and independent Three.js readback for DCC_04, DCC_05 and DCC_13.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Export selected evaluated meshes and approved sockets. Omit helpers, cameras, lights and unused materials. Verify the DCC_02 hinge, scale, bounds, normals, winding and material assignments after import.
- [x] Run glTF validation and read back locally. Reject corrupt buffers, unsupported extensions and external dependencies. Compare a plain GLB with an optimized candidate including decoder cost and geometric error.
- [x] Repeat on clean inputs, record hashes and explain any nondeterministic bytes. Fail publication on unexplained drift or validation failure. Prove the previous good export survives a failed build.

## Evidence and handoff

2026-12-22 • 04cb3f4 integrated at d890e01. [Evidence](../evidence/DCC_03/README.md). Two identical clean exports, independent validation and readback, verified failure isolation and 84/84 combined checks. Plain GLB wins for this fixture. Meshopt also validated after expansion.
