# ENG_10 — Own the life of a scene

Milestone: A3
Depends on: ENG_01, MOD_02, MOD_06
Priority: optional
Owner: warden
Writes: src/engine/scenes, src/cities, tests/eng_10.test.mjs, tasks/evidence/ENG_10
Blocked by: none

## Outcome

Define ownership for scene creation, activation, suspension, unloading and cancellation. GEN_22 builds on this result.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Reuse GEN_05 and align with MOD_06.
- [x] Repeat failed and successful mounts.
- [x] Verify no leaked controls, lights, subscriptions, workers or mission state.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `55cbc80`. [Evidence](../evidence/ENG_10/README.md). Adopted: `src/engine/scenes/mount.ts`, used by M01, M02 and the four residents. After 20 mounts, failed mounts or cancelled ones nothing is left, where before M01 left 20 objects and 340 page elements and residents 40 materials. Speed unchanged. npm test: 1424 pass, 7 skipped, one failed: `plaza` photographed two views before the game draws (CORE_49). CORE_46 repairs that test. Phones were not measured.
