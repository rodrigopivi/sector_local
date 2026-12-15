# CORE_03 — Implement traversal

Milestone: A3
Depends on: QA_03
Priority: required
Owner: codex
Writes: src/traversal.ts, src/walk.ts, src/main.ts, src/tour.ts, src/style.css, tests/traversal.test.mjs, tasks/evidence/CORE_03, README.md
Blocked by: none

## Outcome

Implement capsule collision, gravity, walking, sprint and jump. Fit colliders to stairs, doors, columns, benches and perimeter. Use the ENV_18 barrier segments in src/barriers.ts for the corner colliders and verify them with the player capsule.

## Acceptance

- [x] Traverse the plaza and nave at varied frame rates and test corners and boundaries.
- [x] No clipping, trapping, floating or falling out. Record safe spawn positions.

## Evidence and handoff

15 December 2026 • 45f0d74 integrated as eb11521. [Controls, safe spawn, timing and screenshots](../evidence/CORE_03/README.md). The plaza to organ round trip passed at 15, 30, 60 and 144 simulated fps. Checked the three arcades, three Cathedral doors, corners, eight barriers and perimeter connectivity. node --test tests/traversal.test.mjs passed 9 tests. npm test passed 142 on main. Physical hardware, moving obstacles and complete action bindings remain outside this intact-scene pass. INPUT_01 and CORE_04 can proceed.
