# MOD_15 — Generate a fictional street alone

Milestone: A3
Depends on: MOD_08, MOD_14
Priority: optional
Owner: iris
Writes: packages/world-builder, tools/modules/sketch, tests/mod_02.test.mjs, tests/mod_15.test.mjs, tasks/evidence/MOD_15, packages/gen-core, tools/modules, tests/mod_04.test.mjs, tests/mod_12.test.mjs, tests/mod_13.test.mjs, tests/mod_14.test.mjs, tasks/evidence/MOD_02, tasks/evidence/MOD_12
Blocked by: none

## Outcome

Package a standalone fictional street with a slope, intersection, two building families and one protected lot.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Regenerate it from a seed in a clean project.
- [x] Show a second seed, one override and an unchanged neighboring lot.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Remove the sketch of MOD_02 once the libraries replace it.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `b593005`. [What was made and checks](../evidence/MOD_15/README.md).
