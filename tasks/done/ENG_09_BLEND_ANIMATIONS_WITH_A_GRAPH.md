# ENG_09 — Blend animations with a graph

Milestone: A3
Depends on: ENG_01
Priority: optional
Owner: mason
Writes: src/engine/animation, tests/eng_09.test.mjs, tasks/evidence/ENG_09
Blocked by: none

## Outcome

Prototype a declarative animation graph with locomotion, upper-body aim and procedural foot and hand placement.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Replay standing, walking, sitting, interrupted sitting, mounting and aiming.
- [x] Check continuity, root height, planted feet, weapon alignment and reduced motion.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, `3b8ec07`. **Held.** [Numbers and reasons](../evidence/ENG_09/README.md). The graph works, but a helper of 51 lines that eases one motion into the next does as well where it matters. Both stay in the evidence for SZ_20 and SZ_04. No game code changed, so there is no test file. npm test: 1418 pass, 7 skipped, none fails. New cards: ANIM_11, ANIM_12.
