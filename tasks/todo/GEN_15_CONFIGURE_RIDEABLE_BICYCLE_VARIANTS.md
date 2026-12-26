# GEN_15 — Configure rideable bicycle variants

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: unassigned
Writes: src/generative/vehicles/cycles.ts, src/vehicles/parking.ts, src/vehicles/bicycleModel.ts, content/vehicles/cycles, tests/gen_15.test.mjs, tasks/evidence/GEN_15
Blocked by: none

## Outcome

Bind the existing ride and parking systems to resolved bicycle variants. Keep physics dimensions authoritative.

[Generative Framework](../GENERATIVE.md) · Transport · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Replay the existing nine QA_21 rides including reverse, steering and dismount. Test alternate paint, frame and basket without changing wheelbase or contacts.
- [ ] Verify parked-to-mounted swaps preserve ID, occupancy, controls and shared batches. A decorative variant must remain unmountable.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_15/README.md`. Next consumer — GEN_16.
