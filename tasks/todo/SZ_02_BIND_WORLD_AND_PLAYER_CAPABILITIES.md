# SZ_02 — Bind world and player capabilities

Milestone: A3
Depends on: SZ_01, CORE_22
Priority: required
Owner: unassigned
Writes: src/generative/capabilities, content/cities/arequipa/profiles, tests/sz_02.test.mjs, tasks/evidence/SZ_02
Blocked by: none

## Outcome

Runtime · Attach reversible time, weather, camera, movement, faction, heat and inventory services. Keep aiming separate from locomotion and cinematic ownership.

Follow the [engine plan](../SECTOR_ZONE.md) and [mission table](../../GAME_DESIGN_PLAN.md). Treat this as an integration gate. Split implementation by system and mission with explicit reservations before dispatch.

## Acceptance

- [ ] Bind actions to mission, stage and area as specified in the [campaign rules](../SECTOR_ZONE.md#campaign-rules). Test temporary equipment, permanent unlocks, denied requests and cancellation with synthetic fixtures. Climate and camera alone cannot enable an encounter.
- [ ] Exercise dry to wet to dry, shelter, interrupted blends, lens collision, reduced motion, touch, pause and denied abilities. Confirm normal exploration resumes after abort.
- [ ] Verify every applicable objective, location, climate and payoff against the product table. Run focused tests and npm test. Apply the [review protocol](../ROADMAP.md) to playable changes.

## Evidence and handoff

Pending. Attach build, fixture IDs, checks, measurements, known limits and downstream contracts in tasks/evidence/SZ_02/.
