# ART_16 — Improve resident faces and body generation

Milestone: A3
Depends on: ART_15
Priority: required
Owner: codex
Writes: src/residents, src/residentLooks.ts, src/pedestrians.ts, tools/residents, tests/pedestrians.test.mjs, tasks/evidence/ART_16
Blocked by: none

## Outcome

Blend portrait features into three-dimensional skin, vary head and body geometry, and let authors specify short, heavy and other builds independently.

## Acceptance

- [x] Review matched close and side views and varied silhouettes, including seated and walking residents.
- [x] Verify deterministic controls, fitted assets and renderer costs with tests and captures.

## Evidence and handoff

17 December 2026 • 73380f9 integrated at 2bb2ac5. [Comparisons and costs](../evidence/ART_16/README.md) and [workshop instructions](../../src/residents/README.md). Rebuilt 40 faces, added portrait-specific sculpting and nine controls. Eight explicit builds. Production build and serial suite 298/298 on the identical tree. Integrated build and pedestrian tests 22/22, workshop checks, scope and board passed. Headless WebGPU, WebGL 2 and emulated touch. Expressions remain static. Check higher texture memory and CPU samples on physical phones before increasing detail further.
