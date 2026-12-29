# MOD_26 — Register SectorLocal Arequipa as an instance

Milestone: A3
Depends on: MOD_25
Priority: optional
Owner: codex
Writes: src/main.ts, src/instances, src/cities/arequipa/start.ts, src/cities/arequipa/opening.ts, src/generative/mission/bridge.ts, src/generative/mission/checkpoints.ts, tests/mod_26.test.mjs, tasks/evidence/MOD_26
Blocked by: none

## Outcome

Bind the existing game, city, optional opening, profiles and save identity in one approved instance. Preserve the player experience and the development fixture. Leave district selection to MOD_27.

## Acceptance

- [x] Default tour, ?play and ?campaign=opening retain their behavior. Explicit selection uses a trusted registry. Reject incompatible selections before mounting.
- [x] Preserve the existing campaign key and checkpoint checks. Keep optional campaign code lazy and exploration available on failure.
- [x] Verify compatibility, development isolation, focused checks and smoke. No content or shared library changes.

## Evidence and handoff

2026-12-27 • Merged 9d016c56 at 0aeab0ed. [Checks](../evidence/MOD_26/README.md) on main passed for 176 focused tests (1 skipped), both smoke renderers and all five production scenarios. Full run had 1,437 passes, 7 skips and two failures. All 12 worker tests and 3 bicycle checks passed in isolated reruns. Recorded the intermittent failures in QA_37 and QA_38.
