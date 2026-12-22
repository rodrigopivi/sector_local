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

- [x] Compare both street faces and corner returns against the accepted pilot baseline. Walk and ride both directions. Verify seams, light anchors, doorway widths, roof masks and collision parity.
- [x] Add an alternate lot by data only in a fixture. Prove culling stays per block and changing one seed leaves adjacent parcels and landmarks stable. Leave the rest of the map on its existing builders.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-22 • c75f282 and a28b334 merged as 6a366f7. [Evidence](../evidence/GEN_13/README.md). Twelve lots, both returns, 32 matched pairs, simulated travel both ways and isolated alternate lot. Combined build byte-identical to tested branch, 51 focused passes. Parallel suite 831 passed, 2 skipped, 3 failed. Cycling and traversal reruns passed 3/3 and 16/16. Headless only.
