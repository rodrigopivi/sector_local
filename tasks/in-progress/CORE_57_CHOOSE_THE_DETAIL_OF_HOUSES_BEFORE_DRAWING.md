# CORE_57 — Choose the detail of houses before drawing

Milestone: A3
Depends on: CORE_43, DCC_26
Priority: optional
Owner: iris
Writes: src/houseParts.ts, src/plaza.ts, tests/core_40.test.mjs, tests/core_43.test.mjs, tests/dcc_26.test.mjs, tests/core_57.test.mjs, tasks/evidence/CORE_57
Blocked by: none

## Outcome

The owner sees the cornice and the floor band of the houses at Puente Bolognesi come and go while riding. Each street lists the pieces of its houses, and writes the list again when a house changes its detail. That happened while a picture was being drawn. If the street had just been drawn into a shadow map, Three r180 did not send the new list, so the graphics chip read the new length from the old list, and the last houses lost pieces. Choose before anything is drawn.

## Acceptance

- [ ] The cause is shown by counting frames with an old list, with a picture.
- [ ] No frame with an old list on the same ride, dry and in rain.
- [ ] The mirror of the wet ground no longer changes the detail.
- [ ] Work of a frame before and after.
- [ ] Run npm test.

## Evidence and handoff

Pending.
