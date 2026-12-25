# MOD_10 — Sample terrain from local maps

Milestone: A3
Depends on: MOD_09
Priority: optional
Owner: iris
Writes: packages/world-builder, tests/mod_10.test.mjs, tasks/evidence/MOD_10
Blocked by: none

## Outcome

Separate map readers from terrain sampling.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Accept local normalized inputs with provenance, uncertainty and missing-height handling.
- [x] Reproduce a synthetic slope and compare with GEO_02–04 control samples.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `b593005`. [What was made and checks](../evidence/MOD_10/README.md).
