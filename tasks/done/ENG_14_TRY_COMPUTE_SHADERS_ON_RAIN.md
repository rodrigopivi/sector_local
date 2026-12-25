# ENG_14 — Try compute shaders on rain

Milestone: A3
Depends on: ENG_01, ENG_11
Priority: optional
Owner: iris
Writes: tasks/evidence/ENG_14
Blocked by: none

## Outcome

Prototype WebGPU compute for one measured visual workload such as rain.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [ ] Compare GPU time, frame pacing, transfers, visual quality and battery impact where measurable. Only time was compared: no prototype was built.
- [x] Retain WebGL 2 behavior, indoor rain exclusions and reduced motion.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [ ] Run npm test. Not needed: no code changed.

## Evidence and handoff

25 December 2026, measured at `6ef252f`. [Evidence](../evidence/ENG_14/README.md). Rejected without a prototype: the drops already fall on the graphics chip and take 0.1 to 0.2 ms of it. The cost of rain is the reflecting ground. Phones and battery were not measured. No code changed, npm test not run for it.
