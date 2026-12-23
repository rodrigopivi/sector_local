# DCC_17 — Carve the front of La Compañía

Milestone: A3
Depends on: DCC_16, ENV_74
Priority: optional
Owner: iris
Writes: assets-source/blender/architecture/compania, tools/blender/compania, src/compania, src/moran/build.ts, src/blocks.ts, src/plaza.ts, tests/dcc_16.test.mjs, tests/dcc_17.test.mjs, references/compania/README.md, README.md, tasks/evidence/DCC_17
Blocked by: none

## Outcome

The front of La Compañía stands in the game with flat fields where the church is carved. Rodrigo agreed on 23 December 2026 to take the carving from the open photograph by Unukorno (CC BY 3.0). Derive one shared relief picture from it and draw it on the seven fields of the front, with the credit in the project README.

## Acceptance

- [x] Make the relief picture with a repeatable script from the pinned photograph. Take out the photograph's own large light and shade, and the columns that stand before the fields.
- [x] Line up the carving with the modelled mouldings and compare with the photograph from the same viewpoint, by day, at sunset and at night, on WebGPU and WebGL 2.
- [x] Load the picture without holding up the start. The church stays whole if it fails to load. Report file size, graphics memory and draws.
- [x] Leave the side door in the yard flat unless an open photograph shows its carving well enough, and say so.

## Evidence and handoff

23 December 2026, commit 0b6ca0d. [Report](../evidence/DCC_17/README.md). Seven fields carry the relief, credited in the project README. The side door in the yard, the capitals and the niche figure stay plain. Pictures were compared by day and sunset on WebGPU, and at sunset and night on WebGL 2. 1,119 tests passed, 7 skipped. Frame time was not measured.
