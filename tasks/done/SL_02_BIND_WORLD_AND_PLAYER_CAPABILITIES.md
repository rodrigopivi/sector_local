# SL_02 — Bind world and player capabilities

Milestone: A3
Depends on: SL_01, CORE_22
Priority: required
Owner: codex
Writes: src/generative/capabilities, content/cities/arequipa/profiles, tests/sl_02.test.mjs, tasks/evidence/SL_02
Blocked by: none

## Outcome

Runtime · Attach reversible time, weather, camera, movement, faction, heat and inventory services. Keep aiming separate from locomotion and cinematic ownership.

Follow the [engine plan](../SECTORLOCAL.md) and [mission table](../../GAME_DESIGN_PLAN.md). Treat this as an integration gate. Split implementation by system and mission with explicit reservations before dispatch.

## Acceptance

- [x] Bind actions to mission, stage and area as specified in the [campaign rules](../SECTORLOCAL.md#campaign-rules). Test temporary equipment, permanent unlocks, denied requests and cancellation with synthetic fixtures. Climate and camera alone cannot enable an encounter.
- [x] Exercise dry to wet to dry, shelter, interrupted blends, lens collision, reduced motion, touch, pause and denied abilities. Confirm normal exploration resumes after abort.
- [x] Verify every applicable objective, location, climate and payoff against the product table. Run focused tests and npm test. Apply the [review protocol](../ROADMAP.md) to playable changes.

## Evidence and handoff

2026-12-21 • 698a5e9 • All 69 stages covered. Combined build matched, 13 focused tests passed. Full run had one bicycle timing failure that passed alone and two optional skips. [Simulated host and limits](../evidence/SL_02/README.md).
