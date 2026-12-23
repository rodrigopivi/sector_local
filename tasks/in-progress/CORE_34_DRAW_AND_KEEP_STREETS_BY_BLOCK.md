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

- [ ] Jerusalén and every later block are in the memory budget. The picture stays the same at each street corner, on foot, from the raised camera and in shadows.
- [ ] Compare triangles, draws and graphics memory along the full loop, with the budget on and off, on both renderers. State what was not tried on a phone.
- [ ] `?sectors` stays on request until a real phone has been tried. Run npm test.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/CORE_34/README.md`.
