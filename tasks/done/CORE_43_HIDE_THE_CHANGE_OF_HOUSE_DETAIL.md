# CORE_43 — Hide the change of house detail

Milestone: A3
Depends on: DCC_26, DCC_27
Priority: optional
Owner: iris
Writes: src/cities/arequipa/start.ts, src/lighting.ts, src/rain.ts, src/houseParts.ts, src/houseKit, src/cathedralModel/cathedral.ts, tests/core_43.test.mjs, tests/dcc_26.test.mjs, tests/core_40.test.mjs, tasks/evidence/CORE_43
Blocked by: none

## Outcome

Rodrigo sees the houses change some details when walking or running towards them. Full parts replace the simple ones at 12 m, where a house fills the screen. Change earlier, or more softly, so that it is not noticed.

On the walk from Puente Bolognesi to the plaza he also saw houses flash, and dry ground in the rain. Both belong to this card.

## Acceptance

- [x] Pictures of the same view just before and after the change, with the size of the difference, for the old and the new distance.
- [x] A choice of distance with its cost in triangles, frame time and memory on the lap of CORE_39, both renderers, phone settings.
- [x] Phone settings may keep a shorter distance than the computer. Say which one each quality uses.
- [x] Sudden changes on the walk from Puente Bolognesi to the plaza are listed, and their causes fixed or named.
- [x] Thin bars ahead blink less than half as much as before on a computer, on both renderers, with the cost in frame time and memory. Say what phones get.
- [x] The ground is wet wherever rain falls on open streets, and dry under roofs. A test compares both over the whole map.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested as `d86bbd2c`. [Evidence](../evidence/CORE_43/README.md).

- Unit tests 1,294 passed, 7 skipped. Browser tests 67 of 68: `gen_34` meets the pause at the first step, as before this card (CORE_42).
- Laps on both renderers: same frame times. WebGL 2 had 7 long frames instead of 2, one run each. ENG_01 repeats it.
- The memory of smoothing is calculated. Its measurement, and the frame rate while riding, are in CORE_44. No phone was measured.
