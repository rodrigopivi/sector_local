# CORE_34 — Draw and keep streets by block

Milestone: A3
Depends on: GEO_09, CORE_33
Priority: optional
Owner: iris
Writes: src/blocks.ts, src/sectors.ts, src/plaza.ts, src/cities/arequipa/start.ts, tests/core_34.test.mjs, tests/geo_09.test.mjs, tasks/evidence/CORE_34
Blocked by: none

## Outcome

Whether a street is drawn depends on rules written by hand for each street in `src/plaza.ts`, and `src/sectors.ts` does not know Jerusalén, so `?sectors` never gives its memory back. Before another block opens, let each block state where it can be seen from, and use one list for drawing and for memory.

## Acceptance

- [x] Jerusalén and every later block are in the memory budget. The picture stays the same at each street corner, on foot, from the raised camera and in shadows.
- [x] Compare triangles, draws and graphics memory along the full loop, with the budget on and off, on both renderers. State what was not tried on a phone.
- [x] `?sectors` stays on request until a real phone has been tried. Run npm test.

## Evidence and handoff

23 December 2026, commit 174c86d. [Report](../evidence/CORE_34/README.md). `src/blocks.ts` holds one rule for each piece, used for drawing and for memory, with Jerusalén in the budget. 1,104 views look the same as with everything drawn. 1,075 tests passed, 0 failed, 7 skipped. `?sectors` stays on request: no phone was tried.
