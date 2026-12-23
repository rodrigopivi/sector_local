# ENV_60 — Operate doors and cross thresholds

Milestone: A3
Depends on: ENV_59, INPUT_01, VEH_04
Priority: optional
Owner: unassigned
Writes: src/interiors/doors.ts, src/traversal.ts, src/follow.ts, src/walk.ts, src/input.ts, src/plaza.ts, src/passage.ts, src/passageLayout.ts, src/streets.ts, src/streetFacade.ts, src/rideControl.ts, tests/env_60.test.mjs, tasks/evidence/ENV_60
Blocked by: none

## Outcome

Connect one pilot opening to the existing interaction action, camera and collision. Provide a returnable entrance landing for ENV_61.

[City Immersion](../CITY_IMMERSION.md) · Interactive Architecture · Suggested for Codex. Use ENV_59 door sweep and INPUT_01 actions as the starting point.

Build behind `?interiors`. The ordinary map keeps the closed door until ENV_61 has furnished the room and Rodrigo has seen it. Follow the steps in the [ENV_59 report](../evidence/ENV_59/README.md).

## Acceptance

- [ ] Open, interrupt, reverse and close via keyboard and touch. Check obstruction, focus conflicts, camera clipping and repeated crossing in both directions.
- [ ] Require dismount at the agreed boundary with a clear prompt. Preserve an exit on reload and prevent a closing leaf from trapping a player or NPC.
- [ ] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_60/README.md`.
