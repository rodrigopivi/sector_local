# SL_15 — Prepare city pack contract and migration

Milestone: A3
Depends on: SL_13
Priority: required
Owner: codex
Writes: tasks/evidence/SL_15
Blocked by: none

## Outcome

Extend the SL_13 audit with an offline contract proposal for SL_01. Use the [engine plan](../SECTORLOCAL.md) and [framework](../GENERATIVE.md). Leave runtime, production content and QA_28 inputs unchanged.

## Acceptance

- [x] Map current dependencies and compiler divergence. Define installed policy, resource trust, geography, spawn, climate, factions and capabilities.
- [x] Exercise two data fixtures offline, including reused local IDs, invalid inputs, isolated state, rollback and restoration. Separate design evidence from actual runtime parity.
- [x] Specify migration stages, ownership, rollback and loading, memory and generation budgets. Preserve both adoption gates.

## Evidence and handoff

2026-12-21 · eca413f · [Proposal, fixtures and reproduction](../evidence/SL_15/README.md). Five offline tests passed on combined main. Synthetic-only run passed. SL_13 inventory unchanged. B3 reproduced on three packs. No runtime change, GPU runs or device measurements. QA_28 and GEN_33 remain open.
