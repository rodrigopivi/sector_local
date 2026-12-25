# ENG_05 — Compare physics libraries

Milestone: A3
Depends on: ENG_01, ENG_03
Priority: optional
Owner: smith
Writes: tools/engine/physics, package.json, package-lock.json, tests/eng_05.test.mjs, tasks/evidence/ENG_05
Blocked by: none

## Outcome

Compare Rapier and Jolt with current movement in the same small scene.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Include curbs, walls, stairs, bicycle contacts and movable props.
- [x] Compare fixed-step stability, contact errors, CPU, memory and startup.
- [x] Adopt at most one library, and only for demonstrated needs.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, measured at `974c7fd`. **Held.** [Numbers and reasons](../evidence/ENG_05/README.md). No card needs a physics library yet. If things must stack, topple or push each other, try Rapier first and only for that mission. No game code changed, so there is no test file. npm test: 1388 pass, 7 skipped, one failed: removing a pushchair that was never drawn, a fault of CORE_42 that CORE_49 repairs. Phones were not measured.
