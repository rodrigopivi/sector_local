# MOD_13 — Generate openings and frontages

Milestone: A3
Depends on: MOD_05, MOD_12
Priority: optional
Owner: iris
Writes: packages/world-builder, src/generative/architecture, tests/mod_13.test.mjs, tasks/evidence/MOD_13
Blocked by: none

## Outcome

Generate style-driven opening plans and graded frontages. Coordinate with GEN_54.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Test explicit door, landmark and mission overrides.
- [x] Verify level thresholds, closed collision rings and usable approach paths.
- [x] Run with a synthetic style and without Blender.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `b593005`. [What was made and checks](../evidence/MOD_13/README.md).
