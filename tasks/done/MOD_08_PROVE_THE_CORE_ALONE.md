# MOD_08 — Prove the core alone

Milestone: A3
Depends on: MOD_04, MOD_05, MOD_06, MOD_07
Priority: optional
Owner: iris
Writes: packages/gen-core, tests/mod_08.test.mjs, tasks/evidence/MOD_08, tools/modules
Blocked by: none

## Outcome

Install the locally packed library into a clean standalone example.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Validate, resolve, play and dispose an encounter without Three.js, browser globals, game files or repository aliases.
- [x] Document the API and compatibility guarantees.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `821ed8f`. [What was made and checks](../evidence/MOD_08/README.md).
