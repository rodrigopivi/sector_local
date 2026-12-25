# MOD_14 — Return typed geometry

Milestone: A3
Depends on: MOD_13
Priority: optional
Owner: iris
Writes: packages/world-builder, src/engine/adapters, tests/mod_14.test.mjs, tasks/evidence/MOD_14
Blocked by: none

## Outcome

Return typed geometry, bounds, collision and material keys.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Connect the existing private Three.js adapter.
- [x] Compare matched images, triangle counts, bytes, draw calls and disposal.
- [x] Coordinate with ENG_07 and ENG_08 before changing any shared buffer format.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `b593005`. [What was made and checks](../evidence/MOD_14/README.md).
