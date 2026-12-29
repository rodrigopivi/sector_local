# SL_16 — Flock outcomes

Milestone: A3
Depends on: GEN_20, SL_02, SL_14, CORE_05
Priority: required
Owner: codex
Writes: src/cities/arequipa/flock.ts, src/pigeons.ts, tests/sl_16.test.mjs, tasks/evidence/SL_16
Blocked by: none

## Outcome

Connect the M01 objective to the plaza flock simulation and campaign ledger in isolation. Follow [SL_14](../evidence/SL_14/README.md) and the [campaign rules](../SECTORLOCAL.md#campaign-rules). SL_03 owns combined acceptance.

## Acceptance

- [x] Validate stage, player, local aim, equipment and blockers. Only an authorized local departure counts. Reject stale, duplicate and ambient events.
- [x] Apply tourist and patrol evidence before settlement. Verify clean and disturbed grants, cancellation, replay and reduced motion against the actual scenario.

## Evidence and handoff

2026-12-21 • d92599f integrated as 6e6637d. Confirmed local departures, stage holds, panic and patrol response before one-time settlement. Combined build byte-identical to the worker, 30 focused checks passed. Full suite 764 passed, two skipped and three browser failures passed in serial reruns. Live integration follows in SL_18 and SL_19. [Evidence](../evidence/SL_16/README.md).
