# GEN_16 — Build car and motorbike families

Milestone: A3
Depends on: GEN_15, ART_19
Priority: optional
Owner: unassigned
Writes: src/generative/vehicles/motor.ts, src/sanFrancisco/traffic.ts, content/vehicles/motor, tests/gen_16.test.mjs, tasks/evidence/GEN_16
Blocked by: none

## Outcome

Parameterize the Moral hatchback and add a parked motorcycle with compatible wheels, trim and paint. Separate appearance from traffic or parked behavior.

[Generative Framework](../GENERATIVE.md) · Transport · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Compare vehicle silhouette, tire contacts, clearance and obstacle extents. Show at least two variants per family from data. Reject unsupported driving modes.
- [ ] Retain one-way Moral flow, crossing safety, occlusion and pedestrian-only streets. No new player driving physics in this card.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_16/README.md`. Next consumer — GEN_21.
