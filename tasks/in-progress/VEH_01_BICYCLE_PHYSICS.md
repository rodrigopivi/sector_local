# VEH_01 — Bicycle physics and vehicle core

Milestone: A3
Depends on: ENV_46
Priority: required
Owner: iris
Writes: src/vehicles/types.ts, src/vehicles/surface.ts, src/vehicles/bicycle.ts, src/vehicles/README.md, tests/bicycle.test.mjs, tasks/evidence/VEH_01
Blocked by: none

## Outcome

Add a generic vehicle interface in `src/vehicles/`: mount, ride, dismount, state and footprint. A motorbike can reuse it later.

Build a deterministic bicycle with a single-track (bicycle-geometry) model:
- **Geometry:** wheelbase about 1.05 m. The steering angle is limited by speed. Lean follows the turn, tan(lean) = v²/(g·R), capped near 30°, with a short counter-steer lag.
- **Speeds:** cruise about 4.5 m/s, hard pedalling about 7 m/s, acceleration about 1.2 m/s² from a crank-torque curve. Coast-down comes from rolling and air drag. Brakes reach up to 4 m/s². Pushing the bike is at walking pace.
- **Ground:** the bike uses the existing floor and collision layout. Stairs stop it with a dismount hint. Kerbs up to 12 cm are passable only at low speed. Cobbles add drag and vibration.
- **Collisions:** the bike slides along walls, and a hard hit stops it.

## Acceptance

- [ ] The speed curve, coast-down and braking distances, turning radius against speed, and lean are covered by fixed-step tests.
- [ ] Stairs block and kerbs follow their speed rule. The bike stays on the walkable floor along both plazas and Calle San Francisco.
- [ ] The bike modules import nothing from the renderer, so headless tools and tests can run them.

## Evidence and handoff

Pending
