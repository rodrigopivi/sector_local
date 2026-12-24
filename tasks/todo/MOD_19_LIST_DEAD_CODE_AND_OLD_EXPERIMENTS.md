# MOD_19 — List dead code and old experiments

Milestone: A3
Depends on: MOD_01
Priority: optional
Owner: unassigned
Writes: tools/modules, tests/mod_19.test.mjs, tasks/evidence/MOD_19
Blocked by: none

## Outcome

Rodrigo wants a clean core before the libraries are extracted. List what nothing uses any more, with proof for each entry, and change nothing.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [ ] List unused files, exports, assets and packages, found by a script that follows imports, dynamic imports, workers, content reads and tools.
- [ ] List every address switch and experiment: adopted, rejected or still open, with its card. Name the old versions kept only for comparison.
- [ ] Mark each entry: remove, keep with the reason, or ask Rodrigo. Code that only tests use is named as such. Superseded story and combat code is asked, not assumed.
- [ ] Check leftover worktrees and unmerged branches, including Codex's, and only report them.
- [ ] Give the bytes and lines each removal saves.
- [ ] Run npm test.

## Evidence and handoff

Pending.
