# CORE_09 — Ramp walk into run

Milestone: A3
Depends on: CORE_08
Priority: required
Owner: iris
Writes: src/traversal.ts, src/walk.ts, README.md, tests/traversal.test.mjs, tests/portalStairs.test.mjs, tests/jump.test.mjs, tasks/evidence/CORE_09
Blocked by: none

## Outcome

Raise the walk from 1.9 to 2.2 m/s. After 2 s of continuous full input, ramp into today's 6.4 m/s run without Shift. Make Shift and the outer joystick ring a faster 8 m/s sprint. Scale the portal flights to match: walk 0.9 m/s, automatic run 2.2 m/s and sprint 2.75 m/s. Releasing input, stopping, braking or being blocked resets the 2 s timer. A partly deflected joystick keeps walking. Animation tuning remains with the ANIM cards.

## Acceptance

- [x] Verify walk, automatic run after 2 s and sprint speeds on flat ground and stairs at 30, 60, 120 and 144 Hz with keyboard and analog input.
- [x] Check timer resets, walls, reversal, jumps, collisions and both renderers with no regressions.

## Evidence and handoff

16 December 2026 • Iris 2c2b3d1 integrated and reviewed on 1315cf2. Closed a timing gap where a blocked substep added 8.33 ms after a head-on stop. Pinned stair speeds and verified 30, 60, 120 and 144 Hz on all three portals. Updated Spanish HUD, pause instructions and player guide. Desktop and touch pause text fit at 1280 × 720 and 390 × 844. Main JavaScript grew 442 bytes.

Movement checks 50/50, npm test 232/232, dispatch tests 4/4. Replayed [motion captures](../evidence/CORE_09/README.md) on both headless renderers with matching quarter-second means and no errors. Live device feel and a separate sprint pose remain unverified or deferred.
