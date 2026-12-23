# CORE_31 — Wait for shared shaders

Milestone: A3
Depends on: CORE_30
Priority: optional
Owner: iris-3
Writes: src/renderer.ts, src/cities/arequipa/visitor.ts, tests/core_31.test.mjs, tasks/evidence/CORE_31
Blocked by: none

## Outcome

Make `prepareDraws` wait for shaders that another object is already preparing. Today it returns early for the second object, which caused the greeter's error in [CORE_30](../evidence/CORE_30/README.md).

## Acceptance

- [ ] Reproduce the early return with two objects that share a program on WebGL 2, then show that both wait.
- [ ] Show no longer start and no error in at least 40 WebGL 2 starts. Keep WebGPU unchanged.
- [ ] Run focused checks and npm test.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/CORE_31/README.md`.
