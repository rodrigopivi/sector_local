# GEN_20 — Bridge missions to progression

Milestone: A3
Depends on: SZ_01
Priority: required
Owner: unassigned
Writes: src/generative/mission/bridge.ts, src/generative/mission/graph.ts, src/generative/mission/checkpoints.ts, content/scenarios, tests/gen_20.test.mjs, tasks/evidence/GEN_20
Blocked by: none

## Outcome

Add objective graphs, branches, conditions, retries and declared actions. Build a separate campaign reducer and checkpoint store. Reuse CORE_04 validation patterns. Exercise the M01 → M02 boundary with fixtures and the contracts in [Sector Zone](../SECTOR_ZONE.md).

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Prove M06 scoped access and M13 FPS unlock are distinct. Replay M27–30 checkpoints with durable door state, no duplicate statue and exactly one M29 reward.
- [ ] Cover unreachable nodes, bounded loops, skip, replay, denied saves and content-version migration. Restore from a safe checkpoint with no duplicated rewards or skipped prerequisites.
- [ ] Verify all 31 IDs, act limits, temporary vs permanent unlocks and postgame gating. Test wrong-city saves, rollback after failed activation and duplicate terminal events. Never write pilot, debug or prototype state.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_20/README.md`. Next consumer — SZ_03 and GEN_21.
