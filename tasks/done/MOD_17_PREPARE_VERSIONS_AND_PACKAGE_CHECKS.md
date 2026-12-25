# MOD_17 — Prepare versions and package checks

Milestone: A3
Depends on: MOD_16
Priority: optional
Owner: keeper
Writes: packages, tools/modules, .github/workflows/packages.yml, tests/mod_17.test.mjs, tests/mod_08.test.mjs, tests/mod_16.test.mjs, tasks/evidence/MOD_17
Blocked by: none

## Outcome

Establish package-specific CI, semantic versioning, changelogs and compatibility examples.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Test clean consumer installs from local tarballs and a dry-run release.
- [x] Verify the file allowlist and dependency graph.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `a21d98e`; after it only the workflow's two actions were fixed to commits and a word changed (11 of 11 package tests pass). [Evidence](../evidence/MOD_17/README.md). npm test: 1408 pass, 7 skipped, none fails. The game build is byte for byte the same. Nothing is published. The workflow has not run yet.
