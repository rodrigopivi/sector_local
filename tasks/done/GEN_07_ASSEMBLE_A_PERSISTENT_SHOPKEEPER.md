# GEN_07 — Assemble a persistent shopkeeper

Milestone: A3
Depends on: GEN_03, GEN_04, ART_16, GEN_31
Priority: required
Owner: iris
Writes: src/generative/adapters/resident.ts, src/residentLooks.ts, src/residents/pilot.ts, content/pilot/keeper.json, tests/gen_07.test.mjs, tasks/evidence/GEN_07
Blocked by: none

## Outcome

Resolve one adult resident and compatible clothing through the existing shared body, atlas and rig. Supply a stable dialogue target and gaze anchor.

[Generative Framework](../GENERATIVE.md) · Characters and clothing · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

Use the [measured pilot](../../content/fixtures/gen31/mercaderes.json). Check the keeper’s face and outfit against the bright window in the GEN_02 rainy night view. Record any silhouette risk for GEN_09.

## Acceptance

- [x] Test ID stability after crowd reorder and reload. Reject invalid garment/body pairs or substitute a declared compatible default. Preserve existing residents in parity mode.
- [x] Compare two outfits at conversation range. Test grounded idle and turn poses, continuity on interruption, disposal and no extra copy of the shared atlas.
- [x] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

2026-12-21 • bf05520, a169524 and 7adb156 merged in b261bde. Adult casting corrected in 0a236b8. [Keeper evidence](../evidence/GEN_07/README.md) covers two outfits, both renderers, shared atlas and teardown. 17 keeper tests passed within 155 combined framework and pedestrian checks. Production build byte-identical. Iris reported two keyboard ride failures in the full suite. All three riding checks passed on a clean merged snapshot and on main after refreshing the local Vite cache to exclude archived Three.js copies. Headless only. Next consumers are GEN_12 and GEN_14.
