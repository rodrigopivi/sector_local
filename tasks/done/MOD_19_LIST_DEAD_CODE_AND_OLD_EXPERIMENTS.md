# MOD_19 — List dead code and old experiments

Milestone: A3
Depends on: MOD_01
Priority: optional
Owner: iris
Writes: tools/modules, tests/mod_19.test.mjs, tasks/evidence/MOD_19
Blocked by: none

## Outcome

Rodrigo wants a clean core before the libraries are extracted. List what nothing uses any more, with proof for each entry, and change nothing.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] List unused files, exports, assets and packages, found by a script that follows imports, dynamic imports, workers, content reads and tools.
- [x] List every address switch and experiment: adopted, rejected or still open, with its card. Name the old versions kept only for comparison.
- [x] Mark each entry: remove, keep with the reason, or ask Rodrigo. Code that only tests use is named as such. Superseded story and combat code is asked, not assumed.
- [x] Check leftover worktrees and unmerged branches, including Codex's, and only report them.
- [x] Give the bytes and lines each removal saves.
- [x] Run npm test.

## Evidence and handoff

24 December 2026. [Decisions](../evidence/MOD_19/README.md) on top of [the list](../evidence/MOD_01/dead-code.md). The script of MOD_01 already did the search, so this card added no code and no test. The full suite is the one of CORE_43, on the same game code. Next: MOD_20.
