# MOD_07 — Extract graph transitions

Milestone: A3
Depends on: MOD_05, MOD_06
Priority: optional
Owner: iris
Writes: packages/gen-core, src/generative/mission, tests/mod_07.test.mjs, tasks/evidence/MOD_07, src/generative/capabilities/index.ts, tests/mod_04.test.mjs
Blocked by: none

## Outcome

Extract only reusable graph transitions, conditions and sequencing.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Prove branching, interruption, save and resume with a fictional encounter.
- [x] Campaign progression, dialogue content and camera controls stay in the game.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `821ed8f`. [What was made and checks](../evidence/MOD_07/README.md).
