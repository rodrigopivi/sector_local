# MOD_04 — Extract identities and seeded streams

Milestone: A3
Depends on: MOD_03
Priority: optional
Owner: iris
Writes: packages/gen-core, src/generative/identity.ts, tests/mod_04.test.mjs, tests/gen_04.test.mjs, tasks/evidence/MOD_04
Blocked by: none

## Outcome

Extract stable identities and seeded streams.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Pass the existing GEN_04 vectors, including cross-language checks.
- [x] Reordering records must not change outputs.
- [x] Keep old import paths working through temporary re-exports.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `483a7b8`. [What moved and checks](../evidence/MOD_04/README.md). `src/generative/identity.ts` stays as the place where the game names its label.
