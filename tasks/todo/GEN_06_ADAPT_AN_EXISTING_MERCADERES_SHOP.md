# GEN_06 — Adapt an existing Mercaderes shop

Milestone: A3
Depends on: GEN_02, GEN_03, GEN_04, GEN_31, GEN_32
Priority: required
Owner: unassigned
Writes: src/generative/adapters/frontage.ts, src/mercaderes/build.ts, src/mercaderes/frontages.ts, content/pilot/shop.json, tests/gen_06.test.mjs, tasks/evidence/GEN_06
Blocked by: none

## Outcome

Accept one resolved display definition through the existing parcel builder. Replace the selected lot in a test build exactly once. Export entrance and look-at anchors. Preserve Iris’s shelving work.

[Generative Framework](../GENERATIVE.md) · Architecture · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

Use the GEN_32 stock input to preserve the signed trade and pane lighting. Use the [measured pilot](../../content/fixtures/gen31/mercaderes.json). Bind the measured parcel frame. Zero clearance marks a wall origin, never a walkable spawn.

## Acceptance

- [ ] Match GEN_02 mesh buffers and lights for unchanged inputs and the clearance tests for all 54 lots. Verify unchanged neighbors and no extra draw calls for parity mode.
- [ ] Change only an allowed finish or stock seed and demonstrate a localized difference. Reject geometry encroachment, moved boundaries and edits to the bank or clock. No default route change.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_06/README.md`. Next consumer — GEN_12 and GEN_13.
