# GEN_11 — Interpret the pilot objective

Milestone: A3
Depends on: GEN_03, GEN_04, CORE_04
Priority: required
Owner: codex
Writes: src/generative/mission/pilot.ts, content/pilot/mission.json, tests/gen_11.test.mjs, tasks/evidence/GEN_11
Blocked by: none

## Outcome

Implement a typed event reducer for approach, interact, dialogue, completion and checkpoint recovery. Isolate the pilot from the five-Part prototype and campaign saves.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Consume triggerZone, weatherOverride, objectiveType and unlockReward. Exercise INTERACT with inherited weather and one pilot flag. Prove cancellation releases every override and never advances M01.
- [x] Reject wrong actor, out-of-order events, invalid transitions and duplicate grants. Test leave and return, cancellation mid-line, a stale version and denied storage.
- [x] Replay from each safe checkpoint and verify the same actor, objective and reward count. Keep pilot flags separate from campaign saves. Pilot events must never activate campaign combat.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • 46bb8c9 • [Pilot objective evidence](../evidence/GEN_11/README.md). 7 objective tests and 103 combined framework tests passed, including reversible GEN_09 presentation. Build identical. Scope and board clean. Browser integration remains with GEN_12. Next consumers — GEN_12 and GEN_20.
