# ENG_03 — Load and time a WASM module

Milestone: A3
Depends on: ENG_01, ENG_02
Priority: optional
Owner: smith
Writes: src/engine/wasm, tools/engine/wasm, tests/eng_03.test.mjs, tasks/evidence/ENG_03
Blocked by: none

## Outcome

Add an isolated WASM loader and benchmark harness.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Test cold and warm startup, local asset delivery, memory growth, call overhead, fallback and malformed or missing modules.
- [x] Record download and worker costs.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `e6d0123`. [Numbers and reasons](../evidence/ENG_03/README.md). WASM for our own kernels: **rejected**, the grid of ENG_06 already took the gain. The loader: **held** in `tools/engine/wasm`, because Recast, Rapier and Jolt bring their own. npm test: 1389 pass, 7 skipped, none fails. Phones and other browsers were not measured.
