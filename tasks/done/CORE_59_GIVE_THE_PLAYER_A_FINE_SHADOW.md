# CORE_59 — Give the player a fine shadow

Milestone: A3
Depends on: CORE_56
Priority: optional
Owner: iris
Writes: src/lighting.ts, tests/core_56.test.mjs, tests/core_59.test.mjs, tasks/evidence/CORE_59
Blocked by: none

## Outcome

The owner sees the shadow of the player on foot and on the bicycle in blocks that jump with every small movement. Thin tubes of the bicycle come and go. Make it smooth in shape and in motion, without a slower game.

## Acceptance

- [x] Size of a shadow point near the player, before and after.
- [x] How much the shadow changes between small steps, before and after.
- [x] Pictures on foot and on the bicycle.
- [x] Shadows farther away and the change from one layer to the next are looked at.
- [x] Work of a frame before and after, High and Low.
- [x] Run npm test.

## Evidence and handoff

One point of the shadow map at the feet covers 1.7 cm on foot and 2.3 cm on the bicycle, 5.4 and 7.4 before. Visible jumps fall to between a third and a half. Work of a frame unchanged. Full tests: 1,394 passed, 7 skipped, 0 failed. Not looked at: phones. See [the evidence](../evidence/CORE_59/README.md).
