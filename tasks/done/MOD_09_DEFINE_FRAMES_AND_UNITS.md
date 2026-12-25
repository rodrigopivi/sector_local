# MOD_09 — Define frames and units

Milestone: A3
Depends on: MOD_02, MOD_04
Priority: optional
Owner: iris
Writes: packages/world-builder, tests/mod_09.test.mjs, tasks/evidence/MOD_09, package-lock.json, packages/README.md
Blocked by: none

## Outcome

Define metres, origin, axes, elevation datum, tolerances, winding and stable IDs.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Test coordinate round trips and adjacent sector seams.
- [x] Include a descending street and a bridge deck above another surface.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `821ed8f`. [What was made and checks](../evidence/MOD_09/README.md).
