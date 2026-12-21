# GEN_07 — Assemble a persistent shopkeeper

Milestone: A3
Depends on: GEN_03, GEN_04, ART_16, GEN_31
Priority: required
Owner: unassigned
Writes: src/generative/adapters/resident.ts, src/residentLooks.ts, src/residents/pilot.ts, content/pilot/keeper.json, tests/gen_07.test.mjs, tasks/evidence/GEN_07
Blocked by: none

## Outcome

Resolve one adult resident and compatible clothing through the existing shared body, atlas and rig. Supply a stable dialogue target and gaze anchor.

[Generative Framework](../GENERATIVE.md) · Characters and clothing · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

Use the [measured pilot](../../content/fixtures/gen31/mercaderes.json). Check the keeper’s face and outfit against the bright window in the GEN_02 rainy night view. Record any silhouette risk for GEN_09.

## Acceptance

- [ ] Test ID stability after crowd reorder and reload. Reject invalid garment/body pairs or substitute a declared compatible default. Preserve existing residents in parity mode.
- [ ] Compare two outfits at conversation range. Test grounded idle and turn poses, continuity on interruption, disposal and no extra copy of the shared atlas.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_07/README.md`. Next consumer — GEN_12 and GEN_14.
