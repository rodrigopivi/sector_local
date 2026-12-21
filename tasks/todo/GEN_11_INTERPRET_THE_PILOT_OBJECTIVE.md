# GEN_11 — Interpret the pilot objective

Milestone: A3
Depends on: GEN_03, GEN_04, CORE_04
Priority: required
Owner: unassigned
Writes: src/generative/mission/pilot.ts, content/pilot/mission.json, tests/gen_11.test.mjs, tasks/evidence/GEN_11
Blocked by: none

## Outcome

Implement a typed event reducer for approach, interact, dialogue, completion and checkpoint recovery. Isolate the pilot from the five-Part prototype and campaign saves.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Consume triggerZone, weatherOverride, objectiveType and unlockReward. Exercise INTERACT with inherited weather and one pilot flag. Prove cancellation releases every override and never advances M01.
- [ ] Reject wrong actor, out-of-order events, invalid transitions and duplicate grants. Test leave and return, cancellation mid-line, a stale version and denied storage.
- [ ] Replay from each safe checkpoint and verify the same actor, objective and reward count. Keep pilot flags separate from campaign saves. Pilot events must never activate campaign combat.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_11/README.md`. Next consumer — GEN_12 and GEN_20.
