# ANIM_02 — Blend gaits

Milestone: A3
Depends on: ANIM_01
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/gait.ts, tests/gait.test.mjs, tasks/evidence/ANIM_02, README.md
Blocked by: none

## Outcome

Blend walk, jog and sprint according to actual displacement.

## Acceptance

- [x] Evaluate locally licensed motion clips against the procedural rig. Record provenance and fallback.
- [x] Check planted feet on flat ground and transitions at both frame rates without sliding into obstacles.

## Evidence and handoff

15 December 2026 • 0ed7b44 integrated at 388c1a7. npm test passed all 160 tests. [Gait review, CMU sources, motion preview and timing](../evidence/ANIM_02/README.md) cover 30 and 60 Hz contacts and both renderers. The running cycle extrapolates jog cues. ANIM_03 handles pivots and ANIM_06 covers curb overlap.
