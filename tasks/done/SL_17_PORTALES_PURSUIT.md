# SL_17 — Portales pursuit

Milestone: A3
Depends on: GEN_20, SL_02, SL_14, CORE_05
Priority: required
Owner: codex
Writes: src/cities/arequipa/pursuit.ts, tests/sl_17.test.mjs, tasks/evidence/SL_17
Blocked by: none

## Outcome

Build the M02 pursuit simulation on the SL_14 route with stable actor and gear IDs. Follow [SL_14](../evidence/SL_14/README.md) and the [campaign rules](../SECTORLOCAL.md#campaign-rules). SL_03 owns combined acceptance.

## Acceptance

- [x] Test swept stops, pillar occlusion, temporary loss and reacquisition, paused clocks, safe escape and retry with new tokens.
- [x] Verify both authorized stops, matching recovery, cancellation and replay. Only recovery grants the upgrades.

## Evidence and handoff

2026-12-21 • adc3b74 integrated as 00beeae. Trial route, swept stops, loss, retry and recovery verified. Combined build byte-identical, 32 focused checks passed. Full suite 778 passed, two skips and one riding timing failure reproduced on base. Live staging and tuning follow in SL_20. [Evidence](../evidence/SL_17/README.md).
