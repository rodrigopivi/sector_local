# CORE_40 — Share the repeated parts of houses

Milestone: A3
Depends on: CORE_39
Priority: optional
Owner: unassigned
Writes: src/houseParts.ts, src/northPilot/houses.ts, src/northPilot/build.ts, src/jerusalen/street.ts, src/sectors.ts, src/blocks.ts, tests/core_40.test.mjs, tests/dcc_14.test.mjs, tests/dcc_15.test.mjs, tasks/evidence/CORE_40
Blocked by: none

## Outcome

About 650 generated houses each hold their own copy of every door, window, grille and balcony. One modelled balcony adds about 0.4 MB to each house that has it (DCC_14). Keep one copy of each part and draw it in many places. This comes before new parts: without it a richer kit would raise memory. Start with the balcony and the doorway on Jerusalén, measure, and only then go on to the other streets.

## Acceptance

- [ ] The same views before and after look the same, by day and at night in rain, on both renderers. Tints and lit windows still differ from house to house.
- [ ] Report memory in the page and on the graphics card, draws, triangles and frame time before and after, on one street first. Stop and report if draws or frame time get clearly worse.
- [ ] Parts have a simpler version, or none, far away. Streets still give their memory back (CORE_39).
- [ ] State what a phone was or was not used for. Run npm test.

## Evidence and handoff

Pending.
