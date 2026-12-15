# CORE_07 — Follow one protagonist

Milestone: A3
Depends on: CORE_03
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/follow.ts, src/walk.ts, src/main.ts, src/tour.ts, src/traversal.ts, tests/follow.test.mjs, tests/traversal.test.mjs, tasks/evidence/CORE_07, README.md
Blocked by: none

## Outcome

Control one original third-person character in Caminar. Keep the guided inspection cameras independent.

## Acceptance

- [x] Face actual movement and animate walking, sprinting, jumping and stopping on the existing capsule.
- [x] Orbit independently, keep the feet and heading stable at rest, and retract the camera near walls and piers. Recover after clearing them.
- [x] Exercise desktop and touch controls, re-entry, the plaza and nave, reduced motion and tour restoration. Document visual and timing limitations.

## Evidence and handoff

15 December 2026 • 054d621 integrated as 348e259. [Direct-play route, pose captures, timings and limitations](../evidence/CORE_07/README.md). The controlled browser route reached the organ. Keyboard, touch, re-entry, camera clearance and geometry checks passed. npm test passed 146 tests on main. INPUT_01 retains pointer lock and complete bindings. Hardware results, joint refinement and stair contact remain open for later review.
