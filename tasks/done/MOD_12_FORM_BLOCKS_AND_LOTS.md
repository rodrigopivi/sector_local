# MOD_12 — Form blocks and lots

Milestone: A3
Depends on: MOD_11
Priority: optional
Owner: iris
Writes: packages/world-builder, tests/mod_12.test.mjs, tasks/evidence/MOD_12
Blocked by: none

## Outcome

Extract block formation and lot subdivision. Coordinate with GEN_55.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Preserve exclusions, protected landmarks, access strips, manual overrides and unresolved conflicts.
- [x] Reject invalid or overlapping parcels with source diagnostics.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `b593005`. [What was made and checks](../evidence/MOD_12/README.md).
