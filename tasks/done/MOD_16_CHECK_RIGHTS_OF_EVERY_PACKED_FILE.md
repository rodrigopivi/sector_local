# MOD_16 — Check rights of every packed file

Milestone: A3
Depends on: MOD_08, MOD_15
Priority: optional
Owner: keeper
Writes: tools/modules, tests/mod_16.test.mjs, tasks/evidence/MOD_16
Blocked by: none

## Outcome

Inspect every packed file, transitive dependency, generated output and fixture.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Record source, rights, redistribution conditions and attribution.
- [x] Exclude unapproved maps, photos, character assets, proprietary game content and secrets.
- [x] Track provenance from MOD_01 onward.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `159f7e3`. [Evidence](../evidence/MOD_16/README.md). 96 packed files, all with an origin, nothing forbidden. **Publishing is still not possible:** no licence is chosen and three questions wait for the owner. npm test: 1394 pass, 7 skipped, 2 failed. `capture` hung and was stopped, and passed 7 of 7 alone. `riding` met the `usedTimes` fault of CORE_42, which CORE_49 repaired on main after this branch began.
