# ENG_15 — Decide on custom WASM

Milestone: A3
Depends on: ENG_03, ENG_11
Priority: optional
Owner: iris
Writes: tasks/evidence/ENG_15
Blocked by: none

## Outcome

Consider custom Rust/WASM only for a remaining CPU hotspot.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Comparison with a library and custom code dropped: no hotspot is left to compare.
- [x] Builds, licences and a maintainer dropped: there is no module.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] npm test dropped: no code changed.

## Evidence and handoff

25 December 2026, measured at `6ef252f`. [Evidence](../evidence/ENG_15/README.md). Rejected: the largest function of our own takes 0.2 ms of a frame, so no hotspot is left. No own WASM was written or compared. Phones were not measured.
