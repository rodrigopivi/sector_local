# MOD_06 — Extract resources and sessions

Milestone: A3
Depends on: MOD_05
Priority: optional
Owner: iris
Writes: packages/gen-core, src/generative/resources.ts, src/generative/session.ts, tests/mod_06.test.mjs, tasks/evidence/MOD_06, src/cities/arequipa/visitor.ts, src/generative/city/encounter.ts, src/generative/city/switcher.ts, src/generative/city/session.ts, src/generative/motion/actions/library.ts, src/generative/motion/actions/resident.ts, tests/gen_05.test.mjs, tests/gen_42.test.mjs, tests/sz_01.test.mjs, tests/mod_04.test.mjs, tasks/evidence/GEN_42, tasks/evidence/GEN_43, tasks/evidence/GEN_44, tasks/evidence/SZ_15
Blocked by: none

## Outcome

Extract resource registry and session lifecycle with injected loaders.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Test duplicate loads, failed mounts, cancellation, repeated teardown and shared ownership.
- [x] Release each owned resource once.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `821ed8f`. [What was made and checks](../evidence/MOD_06/README.md).
