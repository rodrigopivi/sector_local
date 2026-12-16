# CORE_08 — Run on portal stairs

Milestone: A3
Depends on: ENV_23
Priority: required
Owner: iris
Writes: src/traversal.ts, src/protagonist.ts, tests/portalStairs.test.mjs, tasks/evidence/CORE_08
Blocked by: none

## Outcome

Let Shift and the outer joystick ring run up and down the three portal stairs to the second floor and roofs. Today a sprint slows to 1.28 m/s on a flight, so the climb still reads as a walk. Keep the 0.78 m/s walk, the flat speeds, collisions, floor selection and the camera clearance from ENV_23 unchanged. Running legs take two treads per step without passing through a tread. Animation polish for all terrain remains with ANIM_06.

## Acceptance

- [x] Run up and down a full flight at 30 and 60 Hz with continuous height, camera and hips, soles on or above the treads and alternating contacts.
- [x] Recheck walking, the stair entry and exit, stopping on a flight and both renderers against the ENV_23 views.

## Evidence and handoff

16 December 2026 • Iris 9b51bd2 merged on main, combined build 80eac37. Added independent speed checks for the lower and rooftop flights in all three portals. Stair tests passed 21/21, npm test passed 223/223 and the board and dispatch checks passed.

[Motion evidence](../evidence/CORE_08/README.md) includes WebGPU and WebGL 2. The headless Municipal WebGPU replay matched all four contact sheets byte for byte. Running reached 2.20 m/s up and down, walking held 0.78 m/s and the walk ascent retained 8.50 mm rise per 60 Hz frame. The main JS file grew 330 bytes. The descent slab edge is visible at both speeds. Check tread shimmer during live play. Landing polish remains with ANIM_06.
