# MOD_26 — Register Sector Zone Arequipa as an instance

Milestone: A3
Depends on: MOD_25
Priority: optional
Owner: codex
Writes: src/main.ts, src/instances, src/cities/arequipa/start.ts, src/cities/arequipa/opening.ts, src/generative/mission/bridge.ts, src/generative/mission/checkpoints.ts, tests/mod_26.test.mjs, tasks/evidence/MOD_26
Blocked by: none

## Outcome

Bind the existing game, city, optional opening, profiles and save identity in one approved instance. Preserve the player experience and the development fixture. Leave district selection to MOD_27.

## Acceptance

- [ ] Default tour, ?play and ?campaign=opening retain their behavior. Explicit selection uses a trusted registry. Reject incompatible selections before mounting.
- [ ] Preserve the existing campaign key and checkpoint checks. Keep optional campaign code lazy and exploration available on failure.
- [ ] Verify compatibility, development isolation, focused checks and smoke. No content or shared library changes.

## Evidence and handoff

Pending
