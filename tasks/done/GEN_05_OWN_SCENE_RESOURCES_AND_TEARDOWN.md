# GEN_05 — Own scene resources and teardown

Milestone: A3
Depends on: GEN_01, CORE_17
Priority: required
Owner: codex
Writes: src/generative/session.ts, src/generative/resources.ts, tests/gen_05.test.mjs, tasks/evidence/GEN_05
Blocked by: none

## Outcome

Build a minimal typed registry and staged session with prepare, activate, cancel and dispose. Shared resources outlive their last use only under an explicit cache budget.

[Generative Framework](../GENERATIVE.md) · Determinism and resource ownership · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Use fake delayed loads to prove a superseded request cannot commit. Fail one of several pending passes and wait for settlement before freeing resources. The old scene must still work.
- [x] Exercise repeated cancellation and disposal, two consumers sharing one material, zero residual listeners and stable references after ten cycles. Measure load and resource counters without gameplay hooks.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

34977ba • [Session evidence](../evidence/GEN_05/README.md). 11/11 focused tests, ten visits with no residual listeners or leases and 100 overlapping requests with one activation. Build unchanged. Full suite 601/604, all three timing failures passed serially. Next consumers — GEN_12 and GEN_22.
