# SL_29 — Stay in the city between missions

Milestone: A3
Depends on: SL_28
Priority: required
Owner: claude
Writes: src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/takedown.ts, src/cities/arequipa/opening.ts, src/walk.ts, src/protagonist.ts, tests/sl_29.test.mjs, tasks/evidence/SL_29
Blocked by: none

## Outcome

On 29 December 2026 Rodrigo asked that the end of a mission neither loads the page nor moves the player. After the pigeons the player stays on the gallery, the map shows the point of M02, and the player walks there.

## Acceptance

- [x] After the last pigeon the page does not load again and the player stays in the same place. The card and the map lead to the tourist.
- [x] After the thief is stopped the player walks back with the bag and gives it to the tourist. Playing again does not load the page.
- [x] Nobody in the scene vanishes in front of the player between the missions, and walls, stairs and bicycles still work after them.
- [x] Works on a first game, with both missions complete, and when the browser cannot save. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Both missions were played in one go with keyboard on WebGPU and with touch at the size of a phone on WebGL 2, without a page load. The way from M01 to M02 was also seen with both missions complete and without a save. [Evidence](../evidence/SL_29/README.md).

A lost chase still takes the player back beside the tourist. Changed tests: 294 passed, 1 skipped. Smoke test passed. The full suite is owed before the next push. A real phone was not used.
