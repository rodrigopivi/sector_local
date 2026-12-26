# CORE_56 — Keep the shadow grid still while riding

Milestone: A3
Depends on: CORE_46, CORE_13
Priority: optional
Owner: iris
Writes: src/lighting.ts, tests/core_56.test.mjs, tasks/evidence/CORE_56
Blocked by: none

## Outcome

The owner sees the borders of some shadows flicker in small steps while riding, also in the passage, and not on foot. The view widens with the speed of the bicycle (65 to 74 degrees), and Three's cascades take their size from the view. Each change of speed gives the points of the shadow maps another size, so every border falls on other points in every frame. Keep the size still while the view changes a little.

## Acceptance

- [x] The cause is shown with numbers and pictures, apart from other causes.
- [x] While the bicycle speeds up and slows down, the size changes at most once each way, and a point of the ground keeps its place in the grid.
- [x] On foot the shadows are as sharp as before.
- [x] Work of a frame before and after.
- [x] Run npm test.

## Evidence and handoff

26 December 2026, tested at `fdf6ee77`. [Evidence](../evidence/CORE_56/README.md): cause, numbers and limits. The effect was shown on Ugarte and Mercaderes, by numbers of changed picture points; the passage view had no sun shadow to judge. 1,389 tests pass, 7 skipped, 0 failed. Laptop only.
