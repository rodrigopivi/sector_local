# DCC_21 — Model the church of San Agustín in Blender

Milestone: A3
Depends on: DCC_18, DCC_19
Priority: optional
Owner: iris-b
Writes: assets-source/blender/architecture/sanAgustin, tools/blender/sanAgustin, src/sanAgustin, references/san-agustin, tests/dcc_21.test.mjs, tasks/evidence/DCC_21
Blocked by: none

## Outcome

The church of San Agustín on its street west of the plaza: the carved front, the tower and the side walls that can be seen, built by a script. The street itself is not open yet. The model waits as a module for the step that opens it. Asked for by Rodrigo on 23 December 2026.

## Acceptance

- [x] The script rebuilds the same file with the pinned Blender. Unknown parts stay plain and are listed. No ornament is invented.
- [x] Compare with open photographs from matching viewpoints, by day and at night, on both renderers, in a study view that does not change the game.
- [x] The module exports one mesh in plaza metres on the mapped outline, its footprints as data, and its street fronts, so that the street card can place it without editing the module.
- [x] Report bytes, triangles, draws and memory, and say what was not measured.

## Evidence and handoff

Done on 23 December 2026. `tasks/evidence/DCC_21/README.md`. The module waits for the street card, which must add the forecourt's ground, `railings`, the convent wall with its stair and the shops on Calle Sucre. The front gets no direct sun in the game. Not measured: frame time and phones.
