# ENV_60 — Operate doors and cross thresholds

Milestone: A3
Depends on: ENV_59, INPUT_01, VEH_04
Priority: optional
Owner: iris-4
Writes: src/interiors/doors.ts, src/traversal.ts, src/follow.ts, src/walk.ts, src/input.ts, src/plaza.ts, src/passage.ts, src/passageLayout.ts, src/streets.ts, src/streetFacade.ts, src/rideControl.ts, tests/env_60.test.mjs, tasks/evidence/ENV_60
Blocked by: none

## Outcome

Connect one pilot opening to the existing interaction action, camera and collision. Provide a returnable entrance landing for ENV_61.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Codex. Use ENV_59 door sweep and INPUT_01 actions as the starting point.

Build behind `?interiors`. The ordinary map keeps the closed door until ENV_61 has furnished the room and Rodrigo has seen it. Follow the steps in the [ENV_59 report](../evidence/ENV_59/README.md).

## Acceptance

- [x] Open, interrupt, reverse and close via keyboard and touch. Check obstruction, focus conflicts, camera clipping and repeated crossing in both directions.
- [x] Require dismount at the agreed boundary with a clear prompt. Preserve an exit on reload and prevent a closing leaf from trapping a player or NPC.
- [x] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

22 December 2026, commit b07080b. [Report](../evidence/ENV_60/README.md). With `?play&interiors` the café door on Pasaje de la Catedral opens into a bare room, by keyboard and touch. The ordinary map is unchanged. npm test: 1,015 passed, 0 failed, 7 skipped, before main with CORE_30 was merged. After that merge 58 focused tests passed.

Accepted with limits. Frame times and a physical phone are pending. At night the player is too dark in the lit room. The switch was not tried with `?sectors` or `?jerusalen`.
