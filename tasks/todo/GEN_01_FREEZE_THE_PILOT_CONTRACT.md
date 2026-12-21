# GEN_01 — Freeze the pilot contract

Milestone: A3
Depends on: CORE_17, QA_22, CORE_04
Priority: required
Owner: unassigned
Writes: content/schema, content/fixtures/gen01, src/generative/contracts.ts, tests/gen_01.test.mjs, tasks/evidence/GEN_01
Blocked by: none

## Outcome

Define version 1 of the pilot vocabulary. Deliver a machine-readable schema, matching strict types, one valid complete pack and isolated bad examples. Start from the planning example. No scene imports.

[Generative Framework](../GENERATIVE.md) · Definition format and validation · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Define the city manifest and mission envelope in [Sector Zone](../SECTOR_ZONE.md). Include a second synthetic city with no Arequipa IDs. Separate schema validation from runtime support.
- [ ] Describe all six definition kinds, anchors, resources, events, ownership, units and valid ranges. Pin limits and an ID grammar. Document unknown-field and version behavior.
- [ ] Check examples, schema/type parity and exact offending paths for dangling IDs, duplicates, cycles, invalid dimensions and disallowed actions. Record any additional enforcement left to GEN_03. Freeze the interface before parallel work.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_01/README.md`. Next consumer — GEN_03, GEN_04 and GEN_05.
