# GEN_20 — Bridge missions to progression

Milestone: A3
Depends on: SZ_01
Priority: required
Owner: codex
Writes: src/generative/mission/bridge.ts, src/generative/mission/graph.ts, src/generative/mission/checkpoints.ts, content/scenarios, tests/gen_20.test.mjs, tasks/evidence/GEN_20
Blocked by: none

## Outcome

Add objective graphs, branches, conditions, retries and declared actions. Build a separate campaign reducer and checkpoint store. Reuse CORE_04 validation patterns. Exercise the M01 → M02 boundary with fixtures and the contracts in [Sector Zone](../SECTOR_ZONE.md).

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Prove M06 scoped access and M13 FPS unlock are distinct. Replay M27–30 checkpoints with durable door state, no duplicate statue and exactly one M29 reward.
- [x] Cover unreachable nodes, bounded loops, skip, replay, denied saves and content-version migration. Restore from a safe checkpoint with no duplicated rewards or skipped prerequisites.
- [x] Verify all 31 IDs, act limits, temporary vs permanent unlocks and postgame gating. Test wrong-city saves, rollback after failed activation and duplicate terminal events. Never write pilot, debug or prototype state.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • 413f2e8 • Six focused tests and combined build passed. All 31 missions, scoped attempts, restore, replay and protected saves. Three timing failures passed serially. [Evidence and limitations](../evidence/GEN_20/README.md).
