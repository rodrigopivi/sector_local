# ANIM_01 — Ease movement

Milestone: A3
Depends on: INPUT_01, ART_08
Priority: required
Owner: codex
Writes: src/traversal.ts, src/walk.ts, tests/traversal.test.mjs, tasks/evidence/ANIM_01, README.md
Blocked by: none

## Outcome

Use frame-independent acceleration, stopping and sprint transitions.

## Acceptance

- [x] Measure start, stop and reversal at 30 and 60 Hz, including joystick input.
- [x] Preserve collision, stair traversal and prompt release on focus loss.

## Evidence and handoff

15 December 2026 • ccab899 integrated at 9e12b23. npm test passed 155 tests. [Measurements, route and cost](../evidence/ANIM_01/README.md) cover stopping and reversing at 30 and 60 Hz, emulated touch, stairs, focus and barriers. Full sprint stops in 0.20 s over 0.64 m. Physical phone testing remains open. ANIM_02 follows for gait blending.
