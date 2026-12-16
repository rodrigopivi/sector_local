# ART_09 — Refine face and glasses

Milestone: A3
Depends on: ART_08
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/face.ts, src/face.jpg, tests/follow.test.mjs, tasks/evidence/ART_09
Blocked by: none

## Outcome

Replace the cartoon facial features with a more natural dimensional face and fitted eyeglasses.

## Acceptance

- [x] Model brow, cheeks, nose, mouth and jaw and integrate local skin detail.
- [x] Fit glasses with clear lenses and temple arms and check front, oblique and side angles.
- [x] Preserve movement, verify WebGPU and WebGL 2 and document visual limitations, provenance and cost.

## Evidence and handoff

15 December 2026 • 786235e integrated at 564d5fa. npm test passed 149 tests on main. [Matched portraits, provenance and cost](../evidence/ART_09/README.md) include both renderer paths. Fixed expressions and stylized hair remain open in [Ideas](../IDEAS.md).
