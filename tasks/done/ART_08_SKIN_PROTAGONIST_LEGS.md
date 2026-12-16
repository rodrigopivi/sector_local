# ART_08 — Skin protagonist legs

Milestone: A3
Depends on: ART_07
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/legSkin.ts, tests/follow.test.mjs, tasks/evidence/ART_08
Blocked by: none

## Outcome

Begin the character rig with continuous skin between shorts and socks. Preserve the art direction and existing movement and camera contracts.

## Acceptance

- [x] Blend knee weights while keeping the calf tattoo attached and the soles planted.
- [x] Check reset, deep bends and both renderer paths, including touch emulation.
- [x] Compare identical close and moving shots and record cost and remaining limitations.

## Evidence and handoff

15 December 2026 • 06723d5 integrated at a7538dd. npm test passed 148 tests on main. [Matched poses, timing and reproduction](../evidence/ART_08/README.md) include both renderer paths and touch emulation. Physical phone performance remains unverified. Sleeve weighting and surface detail remain in [Ideas](../IDEAS.md).
