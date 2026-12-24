# ENG_03 — Load and time a WASM module

Milestone: A3
Depends on: ENG_01, ENG_02
Priority: optional
Owner: unassigned
Writes: src/engine/wasm, tools/engine/wasm, tests/eng_03.test.mjs, tasks/evidence/ENG_03
Blocked by: none

## Outcome

Add an isolated WASM loader and benchmark harness.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [ ] Test cold and warm startup, local asset delivery, memory growth, call overhead, fallback and malformed or missing modules.
- [ ] Record download and worker costs.
- [ ] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [ ] Leave no losing trial or replaced version in the code.
- [ ] Run npm test.

## Evidence and handoff

Pending.
