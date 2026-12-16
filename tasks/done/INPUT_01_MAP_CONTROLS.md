# INPUT_01 — Map controls

Milestone: A3
Depends on: ART_07
Priority: required
Owner: codex
Writes: src/input.ts, src/walk.ts, src/main.ts, src/tour.ts, src/style.css, tests/input.test.mjs, tests/traversal.test.mjs, tasks/evidence/INPUT_01, README.md
Blocked by: none

## Outcome

Map TASK.md actions to camera-relative keyboard movement, third-person orbit with pointer lock and simultaneous touch joystick, look and buttons. Support pause, focus loss and resize.

## Acceptance

- [x] Verify movement plus interaction on desktop and phone with no stuck input after blur.
- [x] Expose all later combat actions through the same bindings and test with input events.

## Evidence and handoff

15 December 2026 • a5a83c1 integrated at 4021936. npm test passed 151 tests. [Browser evidence, reproduction and costs](../evidence/INPUT_01/README.md) cover desktop, simultaneous touch emulation, focus, resize and pause. Physical mobile testing remains open. Interaction reports location until STORY_01 supplies validated story events. Reserved future actions emit intent only. Continue with ANIM_01 and UI_01.
