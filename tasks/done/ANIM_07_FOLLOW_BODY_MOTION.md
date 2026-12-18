# ANIM_07 — Follow body motion

Milestone: A3
Depends on: ANIM_05, ANIM_06
Priority: required
Owner: iris
Writes: src/protagonist.ts, src/secondaryMotion.ts, tests/secondaryMotion.test.mjs, tests/idle.test.mjs, tasks/evidence/ANIM_07
Blocked by: none

## Outcome

Drive hair, backpack and clothing motion from body acceleration.

## Acceptance

- [x] Review start, stop, turn and landing without persistent clipping or oscillation.
- [x] Verify reset, reduced motion and cost on both renderer paths and touch emulation.

## Evidence and handoff

18 December 2026 • cdacd63, merged with QA_20. Long locks hang from a crown pivot and each drawcord from its eyelet. Damped springs lean against acceleration and turns: hair trails starts, swings forward on braking and outward on turns, and settles within about a second; cords swing away from the chest. Limits measured against the hood keep added clipping within 7 % of rest. Springs are frame-rate independent, zero on reset, and calmer under reduced motion. Checked on WebGPU, WebGL 2 and touch emulation. The ANIM_05 removal left no backpack to animate. +3 draws, +1.2 µs pose, +2.4 KB entry. npm test 429/429 combined. Headless only. Rigid locks allow only about 5 mm backward trail; strand hair would allow more. Merged at the user's request while the coordinator was away. [Evidence and limits](../evidence/ANIM_07/README.md).
