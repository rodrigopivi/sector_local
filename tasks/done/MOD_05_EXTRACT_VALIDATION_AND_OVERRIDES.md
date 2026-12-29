# MOD_05 — Extract validation and overrides

Milestone: A3
Depends on: MOD_04
Priority: optional
Owner: iris
Writes: packages, vite.config.js, tsconfig.json, README.md, tools/modules, tests/mod_03.test.mjs, tests/mod_04.test.mjs, tests/sl_01.test.mjs, src/generative/contracts.ts, src/generative/validate.ts, src/generative/resolve.ts, tests/mod_05.test.mjs, tasks/evidence/MOD_05
Blocked by: none

## Outcome

Extract schema loading, validation, defaults and overrides.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Preserve errors and field paths, reject invalid seeds and resource kinds, and verify callers' inputs remain unchanged.
- [x] Keep the game schema injectable.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `821ed8f`. [What was made and checks](../evidence/MOD_05/README.md).
