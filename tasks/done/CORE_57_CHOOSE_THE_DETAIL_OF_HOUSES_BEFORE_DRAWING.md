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

- [x] The cause is shown by counting frames with an old list, with a picture.
- [x] No frame with an old list on the same ride, dry and in rain.
- [x] The mirror of the wet ground no longer changes the detail.
- [x] Work of a frame before and after.
- [x] Run npm test.

## Evidence and handoff

Frames with an old list on the ride at Puente Bolognesi: 106 of 2,679 before, 0 after, dry and in rain. Work of a frame unchanged. Full tests: 1,391 passed, 7 skipped, 0 failed; a first run had one failure in a test of ENG_10, looked into in the evidence and planned as CORE_58. Not looked at: WebGL 2 in the browser, phones. See [the evidence](../evidence/CORE_57/README.md).
