# SL_13 — Audit city dependencies ahead of SL_01

Milestone: A3
Depends on: GEN_12
Priority: required
Owner: codex
Writes: tasks/evidence/SL_13
Blocked by: none

## Outcome

Document the city boundary on the GEN_12 build while QA_28 runs independently. Preserve the reviewed runtime and the QA_28 adoption gate.

## Acceptance

- [x] Inventory direct and transitive city dependencies with a reproducible read-only audit.
- [x] Define migration stages, proposed reservations, downstream interfaces, rollback and tests for SL_01.
- [x] Assess CORE_05 dependencies and record decisions requiring QA_28 evidence.

## Evidence and handoff

2026-12-21 • a4fa7f8 • [Audit and migration plan](../evidence/SL_13/README.md). Reproduced the 14-module inventory exactly. QA_28 remains independent. Next consumer is SL_01.
