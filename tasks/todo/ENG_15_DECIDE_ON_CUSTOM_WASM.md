# ENG_15 — Decide on custom WASM

Milestone: A3
Depends on: ENG_03, ENG_11
Priority: optional
Owner: unassigned
Writes: tools/engine/custom, tests/eng_15.test.mjs, tasks/evidence/ENG_15
Blocked by: none

## Outcome

Consider custom Rust/WASM only for a remaining CPU hotspot.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [ ] Compare optimized TypeScript, a maintained library and custom code on the same fixtures.
- [ ] Require end-to-end improvement, reproducible builds, license review and an identified maintainer.
- [ ] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [ ] Leave no losing trial or replaced version in the code.
- [ ] Run npm test.

## Evidence and handoff

Pending.
