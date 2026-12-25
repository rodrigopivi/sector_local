# MOD_03 — Introduce private workspaces

Milestone: A3
Depends on: MOD_02, MOD_20
Priority: optional
Owner: iris
Writes: package.json, package-lock.json, tsconfig.json, vite.config.js, packages, tools/modules, tests/mod_03.test.mjs, tasks/evidence/MOD_03
Blocked by: none

## Outcome

Introduce private npm workspaces with explicit exports and boundary checks.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Keep the root game runnable with existing commands.
- [x] Verify a clean install, typecheck, tests and production build.
- [x] Coordinate root manifest and lockfile ownership.
- [x] Record the origin and licence of everything that moved. No Arequipa data, photos, characters or story in the package.
- [x] Remove the old copy when its last user has moved.
- [x] Run npm test.

## Evidence and handoff

24 December 2026. [How it works and checks](../evidence/MOD_03/README.md). Tested in full together with MOD_04 on `483a7b8`.
