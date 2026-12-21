# CORE_23 — Plan asset streaming and loading

Milestone: A3
Depends on: ART_03, CORE_17
Priority: required
Owner: codex
Writes: tasks/evidence/CORE_23
Blocked by: none

## Outcome

Prepare CORE_05 without changing runtime behavior or deciding QA_28.

## Acceptance

- [x] Reproduce a production asset inventory and distinguish transfer, memory and first control.
- [x] Map dependencies, staged and predictive loading, resource ownership, cancellation and recovery.
- [x] Propose measurable desktop and mobile budgets, implementation sequence and verification cases.

## Evidence and handoff

2026-12-21 • bb67586 • [Production inventory, recovery probes and implementation plan](../evidence/CORE_23/README.md). Verified 38 files and 15 headless launches. HDR failure blocks entry. No runtime changes or device certification. Next consumer is CORE_05.
