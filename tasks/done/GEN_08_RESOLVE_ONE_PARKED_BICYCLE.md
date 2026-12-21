# GEN_08 — Resolve one parked bicycle

Milestone: A3
Depends on: GEN_03, GEN_04, VEH_04, GEN_31
Priority: required
Owner: codex
Writes: src/generative/adapters/bicycle.ts, content/pilot/bicycle.json, tests/gen_08.test.mjs, tasks/evidence/GEN_08
Blocked by: none

## Outcome

Use ParkedBicycle and existing parking and model helpers for one parked prop. Keep it explicitly decorative in the pilot and separate from the ride registry.

[Generative Framework](../GENERATIVE.md) · Transport · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

Use the [measured pilot](../../content/fixtures/gen31/mercaderes.json). Use the resolved stand yaw directly. The measured quarter-turn is already in the fixture.

## Acceptance

- [x] Test wheel contacts, lean, steering, basket and obstacle bounds from the same resolved record. Preserve the passing lane, door opening and camera boom.
- [x] Show two paint variants using existing materials. Verify no mount prompt, no duplicate ID and that existing bicycles still mount and dismount.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • 0724dc7 • [Bicycle evidence](../evidence/GEN_08/README.md). 157 focused tests and three browser riding tests passed. Twelve matched views on both renderers, one extra draw. Production build unchanged. Scope and board clean. GEN_12 owns scene insertion and cleanup. GEN_15 owns rideable variants.
