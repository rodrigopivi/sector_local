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

- [x] Reproduce the early return with two objects that share a program on WebGL 2, then show that both wait.
- [x] Show no longer start and no error in at least 40 WebGL 2 starts. Keep WebGPU unchanged.
- [x] Run focused checks and npm test.

## Evidence and handoff

22 December 2026, commits c301498 and de43e4a. [Report](../evidence/CORE_31/README.md). An object now waits for a shader program that another one is preparing on WebGL 2, for at most 10 s. The greeter still starts at once and only his picture is held back. No error in 64 starts. No longer start was seen within the spread of the measurements. WebGPU is unchanged.

npm test: 1,030 passed, 2 failed, 7 skipped. Both failures were the bicycle CPU comparison, which passed alone. No physical phone was used. Recheck `renderer._pipelines.getForRender` at any Three upgrade.
