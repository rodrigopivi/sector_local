# ENV_17 — Give the arcades full building depth

Milestone: A2P
Depends on: ENV_16
Priority: required
Owner: codex
Writes: src/portales.ts, src/arcadeBuilding.ts, src/tour.ts, tools/check-streets.mjs, tests/arcadeBuilding.test.mjs, tasks/evidence/ENV_17
Blocked by: none

## Outcome

Give San Agustín, Flores and Municipal substantial anonymous commercial architecture behind the covered walks. Depths remain estimates.

## Acceptance

- [x] Build both storeys, side elevations, roof, rear wall and actual recessed openings. Leave businesses out.
- [x] Verify all six ends, the walkway, cross streets and adjustable bays.
- [x] Review matched views from street level and above on both renderers. Record costs and tests.

## Evidence and handoff

14 December 2026 · [Gallery](../evidence/ENV_17/index.html) and [dimensions and review](../evidence/ENV_17/README.md).

All 23 tests passed with `npm test`. Checked 24 matched pairs from `node tools/check-streets.mjs --depth`. The merged tree matches the tested branch and passed all three arcade and architecture tests. Shell dimensions and side elevations remain provisional. ART_03 should profile the additional geometry on physical devices.
