# CORE_43 — Hide the change of house detail

Milestone: A3
Depends on: DCC_26, DCC_27
Priority: optional
Owner: unassigned
Writes: src/cities/arequipa/start.ts, src/lighting.ts, src/rain.ts, src/houseParts.ts, src/houseKit, src/cathedralModel/cathedral.ts, tests/core_43.test.mjs, tests/dcc_26.test.mjs, tests/core_40.test.mjs, tasks/evidence/CORE_43
Blocked by: none

## Outcome

Rodrigo sees the houses change some details when walking or running towards them. Full parts replace the simple ones at 12 m, where a house fills the screen. Change earlier, or more softly, so that it is not noticed.

On the walk from Puente Bolognesi to the plaza he also saw houses flash, and dry ground in the rain. Both belong to this card.

## Acceptance

- [ ] Pictures of the same view just before and after the change, with the size of the difference, for the old and the new distance.
- [ ] A choice of distance with its cost in triangles, frame time and memory on the lap of CORE_39, both renderers, phone settings.
- [ ] Phone settings may keep a shorter distance than the computer. Say which one each quality uses.
- [ ] Sudden changes on the walk from Puente Bolognesi to the plaza are listed, and their causes fixed or named.
- [ ] Thin bars ahead blink less than half as much as before on a computer, on both renderers, with the cost in frame time and memory. Say what phones get.
- [ ] The ground is wet wherever rain falls on open streets, and dry under roofs. A test compares both over the whole map.
- [ ] Run npm test.

## Evidence and handoff

Paused on 24 December 2026 at Rodrigo's request. The code is merged in main (`dc2bca23`) and Rodrigo tested it by hand. The full tests and the lap on both renderers have not been run on it, so the boxes stay open. See the [evidence](../evidence/CORE_43/README.md) and the [state of the optimizations](../OPTIMIZATION.md).
