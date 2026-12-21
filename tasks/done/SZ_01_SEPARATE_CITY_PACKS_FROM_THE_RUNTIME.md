# SZ_01 — Separate city packs from the runtime

Milestone: A3
Depends on: QA_28, SZ_13, GEN_33, SZ_15
Priority: required
Owner: codex
Writes: vite.config.js, src/main.ts, src/walk.ts, tests/debug.test.mjs, tests/pigeons.test.mjs, tests/pedestrians.test.mjs, tools/generative/baseline.mjs, src/cities/arequipa, src/follow.ts, src/generative/camera/pilot.ts, src/generative/adapters/frontage.ts, src/generative/adapters/bicycle.ts, src/generative/adapters/resident.ts, src/generative/city, src/generative/pilot.ts, src/generative/validate.ts, content/cities/arequipa/manifest.json, content/fixtures/cities, tests/sz_01.test.mjs, tests/gen_03.test.mjs, tools/generative/compile.mjs, tools/generative/packagePilot.mjs, src/generative/pilotCity.ts, tsconfig.json, tasks/evidence/SZ_01
Blocked by: none

## Outcome

City contract · Load one versioned city catalog with local resources, climate, factions, anchors and mission capabilities. Adapt the existing Arequipa builders through an instance entry point.

Follow the [engine plan](../SECTOR_ZONE.md) and [mission table](../../GAME_DESIGN_PLAN.md). Treat this as an integration gate. Split implementation by system and mission with explicit reservations before dispatch.

Read the [SZ_13 dependency audit and staged migration plan](../evidence/SZ_13/README.md) and [SZ_15 contract proposal and offline probes](../evidence/SZ_15/README.md) before claiming implementation. Confirm QA_28 adoption and expand reservations before wiring existing builders.

## Acceptance

- [x] QA_28 B3. Use one installed city policy in the CLI, packager and runtime. Require explicit selection of the GEN_03 test inventory. Compare acceptance and rejection across all three for published packs, assembled variants and invalid bindings. Select new variants by validated manifest ID. Reject unknown IDs before fetching. Keep the night preset as assembly input until GEN_37.
- [x] Swap to a minimal second fixture and back. Verify no city imports in the runtime, no leaked resources or IDs and rollback on missing content.
- [x] Verify every applicable objective, location, climate and payoff against the product table. Run focused tests and npm test. Apply the [review protocol](../ROADMAP.md) to playable changes.

## Evidence and handoff

2026-12-21 • Integrated through 48b0f8a. [Eight phases and final review](../evidence/SZ_01/README.md). Installed policy shared across CLI, packaging and game. 24 focused tests, design audit, isolated dependency check and both backend rollback probes passed. Phase 8 full run had two known bicycle timing failures and two optional skips. Browser switching uses isolated documents. No physical-device measurement.
