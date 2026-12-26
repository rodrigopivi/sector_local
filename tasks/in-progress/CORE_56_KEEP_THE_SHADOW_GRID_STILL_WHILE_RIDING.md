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

- [ ] The cause is shown with numbers and pictures, apart from other causes.
- [ ] While the bicycle speeds up and slows down, the size changes at most once each way, and a point of the ground keeps its place in the grid.
- [ ] On foot the shadows are as sharp as before.
- [ ] Work of a frame before and after.
- [ ] Run npm test.

## Evidence and handoff

Pending.
