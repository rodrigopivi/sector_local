# ART_07 — Refine protagonist

Milestone: A3
Depends on: CORE_07
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/characterTexture.ts, src/follow.ts, src/walk.ts, src/tour.ts, src/style.css, tests/follow.test.mjs, tasks/evidence/ART_07, README.md
Blocked by: none

## Outcome

Make the player recognizable from all angles and easier to inspect and control.

## Acceptance

- [x] Slim build, long hair, blue hoodie, shorts, backpack and original dragon calf tattoo with more natural proportions and surface detail.
- [x] Add bounded zoom and optional mouse capture while preserving orbit, obstacle clearance, reduced motion and tour restoration.
- [x] Review matched views and movement, test desktop and touch and record costs and limitations.

## Evidence and handoff

15 December 2026 • 94f4f1b integrated at 21b2778. All 147 tests passed on main. [Views, route and timing](../evidence/ART_07/README.md) cover sunrise, the nave, desktop pointer capture and touch emulation. Close-up facial detail, hair and rigid joint seams remain open in [Ideas](../IDEAS.md). INPUT_01 retains action mapping and simultaneous touch work.
