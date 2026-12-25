# MOD_11 — Generate streets and sidewalks

Milestone: A3
Depends on: MOD_10
Priority: optional
Owner: iris
Writes: packages/world-builder, tests/mod_11.test.mjs, tasks/evidence/MOD_11
Blocked by: none

## Outcome

Generate roads, curbs, ramps, stairs and connected sidewalks.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Check cross-street joins in both directions, usable widths, stair alternatives and surface identity where elevations overlap.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `b593005`. [What was made and checks](../evidence/MOD_11/README.md).
