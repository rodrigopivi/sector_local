# GEN_14 — Compose bodies and wardrobes

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: unassigned
Writes: src/generative/wardrobe, content/wardrobe, src/residentLooks.ts, src/residents/layers.ts, tests/gen_14.test.mjs, tasks/evidence/GEN_14
Blocked by: none

## Outcome

Expand the existing resident adapter to bodies, hair, garment slots, tints and constrained accessories. Keep unique story characters pinned.

[Generative Framework](../GENERATIVE.md) · Characters and clothing · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Exercise the entire supported compatibility matrix and a fixed crowd. Check clipping during seated, walking and cycling poses, recovery after outfit changes and stable saved identities.
- [ ] Measure atlas and rig sharing, fallback for missing garments and variation across districts. Reject an impossible outfit with an actionable error.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_14/README.md`. Next consumer — GEN_21 and ART_30.
