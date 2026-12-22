# GEN_13 — Compile a full street block

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: codex
Writes: src/streetFacade.ts, src/rain.ts, src/generative/architecture, content/districts/mercaderes, src/mercaderes/build.ts, src/mercaderes/frontages.ts, tests/gen_13.test.mjs, tasks/evidence/GEN_13
Blocked by: none

## Outcome

Convert one complete Mercaderes block into reusable lot, floor, opening, shop and shelter definitions. Preserve reference-driven geometry and grade overrides.

[Generative Framework](../GENERATIVE.md) · Architecture · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Compare both street faces and corner returns against the accepted pilot baseline. Walk and ride both directions. Verify seams, light anchors, doorway widths, roof masks and collision parity.
- [ ] Add an alternate lot by data only in a fixture. Prove culling stays per block and changing one seed leaves adjacent parcels and landmarks stable. Leave the rest of the map on its existing builders.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_13/README.md`. Next consumer — GEN_22 and ENV_59.
