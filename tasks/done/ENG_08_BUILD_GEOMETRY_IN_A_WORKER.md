# ENG_08 — Build geometry in a worker

Milestone: A3
Depends on: ENG_02, MOD_02
Priority: optional
Owner: iris
Writes: src/engine/geometry, src/chili/build.ts, src/chili/avenue.ts, src/bolivar/cutting.ts, src/bolivar/ground.worker.ts, src/paving, src/plaza.ts, tests/eng_08.test.mjs, tasks/evidence/ENG_08
Blocked by: none

## Outcome

Move one measured runtime geometry workload to a worker. Agree on residency with GEN_22.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Compare prebuilt, synchronous and worker outputs.
- [x] Test approach, retreat, re-entry and rapid travel.
- [x] Preserve content IDs, collision availability, material reuse and fallback.
- [x] Use ENG_03 only if comparing WASM.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested on `c786f1a`. [What was made and checks](../evidence/ENG_08/README.md).
