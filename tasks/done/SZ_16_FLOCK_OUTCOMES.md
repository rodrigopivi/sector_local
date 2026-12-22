# SZ_16 — Flock outcomes

Milestone: A3
Depends on: GEN_20, SZ_02, SZ_14, CORE_05
Priority: required
Owner: codex
Writes: src/cities/arequipa/flock.ts, src/pigeons.ts, tests/sz_16.test.mjs, tasks/evidence/SZ_16
Blocked by: none

## Outcome

Connect the M01 objective to the plaza flock simulation and campaign ledger in isolation. Follow [SZ_14](../evidence/SZ_14/README.md) and the [campaign rules](../SECTOR_ZONE.md#campaign-rules). SZ_03 owns combined acceptance.

## Acceptance

- [x] Validate stage, player, local aim, equipment and blockers. Only an authorized local departure counts. Reject stale, duplicate and ambient events.
- [x] Apply tourist and patrol evidence before settlement. Verify clean and disturbed grants, cancellation, replay and reduced motion against the actual scenario.

## Evidence and handoff

2026-12-21 • d92599f integrated as 6e6637d. Confirmed local departures, stage holds, panic and patrol response before one-time settlement. Combined build byte-identical to the worker, 30 focused checks passed. Full suite 764 passed, two skipped and three browser failures passed in serial reruns. Live integration follows in SZ_18 and SZ_19. [Evidence](../evidence/SZ_16/README.md).
