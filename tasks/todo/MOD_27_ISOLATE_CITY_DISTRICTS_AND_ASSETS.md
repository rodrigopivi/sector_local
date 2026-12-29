# MOD_27 — Isolate city districts and assets

Milestone: A3
Depends on: MOD_26
Priority: optional
Owner: unassigned
Writes: content/cities/arequipa/index.json, content/streets/README.md, src/cities/arequipa/districts.ts, src/dataStreets/layout.ts, src/dataStreets/read.ts, tools/city-index.mjs, tests/gen_59.test.mjs, tests/mod_27.test.mjs, tasks/evidence/MOD_27
Blocked by: none

## Outcome

Select Arequipa street packs explicitly before bundling and planning. Index local landmark assets and named places without moving content or adding a runtime download. Keep new streets data driven.

## Acceptance

- [ ] Only registered districts enter the build, planning and collision layout. A foreign broken district cannot affect Arequipa.
- [ ] Keep existing pack IDs, revisions, seeds, streets, house designs, wall and rail outputs. Retain source locations for invalid selected records and references.
- [ ] Document data authoring and verify the asset and place index, focused tests and browser smoke checks.

## Evidence and handoff

Shelved for GEN_62. Keep agent/mod_27-codex at tested commit 21f36a11. Review against current main and rerun integration checks before merging.
