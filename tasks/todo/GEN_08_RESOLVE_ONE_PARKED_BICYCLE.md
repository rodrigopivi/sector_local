# GEN_08 — Resolve one parked bicycle

Milestone: A3
Depends on: GEN_03, GEN_04, VEH_04, GEN_31
Priority: required
Owner: unassigned
Writes: src/generative/adapters/bicycle.ts, content/pilot/bicycle.json, tests/gen_08.test.mjs, tasks/evidence/GEN_08
Blocked by: none

## Outcome

Use ParkedBicycle and existing parking and model helpers for one parked prop. Keep it explicitly decorative in the pilot and separate from the ride registry.

[Generative Framework](../GENERATIVE.md) · Transport · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

Use the [measured pilot](../../content/fixtures/gen31/mercaderes.json). Use the resolved stand yaw directly. The measured quarter-turn is already in the fixture.

## Acceptance

- [ ] Test wheel contacts, lean, steering, basket and obstacle bounds from the same resolved record. Preserve the passing lane, door opening and camera boom.
- [ ] Show two paint variants using existing materials. Verify no mount prompt, no duplicate ID and that existing bicycles still mount and dismount.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_08/README.md`. Next consumer — GEN_12 and GEN_15.
