# ENG_07 — Simplify meshes offline

Milestone: A3
Depends on: ENG_01
Priority: optional
Owner: smith
Writes: tools/engine/meshes, tests/eng_07.test.mjs, tasks/evidence/ENG_07
Blocked by: none

## Outcome

Test offline meshoptimizer on one building and one repeated street asset.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Compare download bytes, decode time, GPU buffers, draws, visual seams, silhouette and LOD transitions against CORE_35.
- [x] Keep collision stable.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, measured on `016168a`. **Rejected.** [Numbers and reasons](../evidence/ENG_07/README.md). It saves 4.9 % of the triangles of the Cathedral and 1.3 % of its download. No game code changed, so there is no test file. One finding is worth following: [CORE_50](../todo/CORE_50_STORE_THE_CATHEDRAL_SMALLER.md). In npm test one browser test failed, "player moves", known from main.
