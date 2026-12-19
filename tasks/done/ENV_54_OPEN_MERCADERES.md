# ENV_54 — Open the first Mercaderes block

Milestone: A3
Depends on: ENV_53, ART_20
Priority: required
Owner: codex
Writes: src/mercaderes, src/streets.ts, src/terraces.ts, src/plaza.ts, src/traversal.ts, src/barriers.ts, src/rain.ts, src/walk.ts, src/fixtureLight.ts, src/lighting.ts, src/vehicles/surface.ts, tests/mercaderes.test.mjs, tests/barriers.test.mjs, tests/traversal.test.mjs, tests/streets.test.mjs, tests/rain.test.mjs, tasks/evidence/ENV_54
Blocked by: none

## Outcome

Connect the plaza to a temporary closure before Jerusalén. Reserve shared paths after checking active bicycle work. Follow the [Mercaderes plan](../MERCADERES.md).

## Acceptance

- [x] Replace only the northeast rail and reconcile the corner returns, floors, solids and camera.
- [x] Match the arch and first façades against the westward views. Check wetness and lighting.
- [x] Walk both ways without a hitch, step or camera snag. Regression test all retained rails.
- [x] Match the 95 mm raised return at X 74 and cross the X 150 ground boundary without clipping, gaps or flicker. Verify camera and wet paving outside the old Z limits.

## Evidence and handoff

2026-12-19 • cc3b3b8 • [Review](../evidence/ENV_54/README.md). First block open to X 180.4. Tested both ways, corner taper, floor seam, retained rails, wet paving and lighting. Headless WebGPU and WebGL 2. npm test 511/511. No physical phone measurement.
