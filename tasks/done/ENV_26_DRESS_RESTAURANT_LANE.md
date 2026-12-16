# ENV_26 — Dress restaurant lane

Milestone: A3
Depends on: ENV_24
Priority: required
Owner: codex
Writes: src/passageLayout.ts, src/passage.ts, src/passageDining.ts, src/plaza.ts, src/traversal.ts, src/follow.ts, tests/passage.test.mjs, tasks/evidence/ENV_26
Blocked by: none

## Outcome

Build photorealistic restaurant terraces along the lane. Match the tall sillar wall, shop recesses, wrought iron, planters, tables, canvas and planting. Add walkable sidewalks along both sides of Santa Catalina and San Francisco. Leave the rear gate shut. Keep all art local, batch repeated props and preserve the existing dry plaza.

Use the [REF_05 map and review views](../evidence/REF_05/README.md) and [photo study](../../references/pasaje/README.md).

## Acceptance

- [x] Compare views in both directions against photos 1–4 and 7. Vary furniture groups and preserve doorway clearance and a provisional 2.4 m continuous route. Confirm tables and planters have matching collision and camera clearance.
- [x] Verify both sidewalks on both streets, including curb transitions to the lane and the plaza.
- [x] Measure startup bytes, draw calls and frame cost on Low and High in WebGPU and WebGL 2. Verify touch and reduced motion.

## Evidence and handoff

16 December 2026 • 71a504e integrated at 8c1e981. [Visual review, captures and measurements](../evidence/ENV_26/README.md). Four sidewalks and 33 dining groups, 25 parasols, 13 planters. Scope, board and focused checks passed. The initial npm test passed 268/269 with Caminar timing out before canvas initialization at 30 seconds. The unchanged production build passed 269/269 with `node --test --test-concurrency=2 tests/*.test.mjs`. All five headless routes passed. Startup transfer peaked at 14,908,558 bytes. A WebGL 2 desktop cold start took 22.66 seconds in the budget run. Check that variability and physical phone performance in QA_19. ENV_27 covers lamps and weather. ENV_25 stays optional.
