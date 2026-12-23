# DCC_22 — Model Casa del Moral in Blender

Milestone: A3
Depends on: DCC_18, DCC_19
Priority: optional
Owner: iris-c
Writes: assets-source/blender/architecture/casaMoral, tools/blender/casaMoral, src/casaMoral, references/casa-del-moral, tests/dcc_22.test.mjs, tasks/evidence/DCC_22
Blocked by: none

## Outcome

Casa del Moral at Moral and Simón Bolívar: the street front with its carved doorway and barred windows, the side wall and what can be seen of the first patio through the door, built by a script. The corner is not open yet. The model waits as a module for the step that opens it. Asked for by Rodrigo on 23 December 2026.

## Acceptance

- [x] The script rebuilds the same file with the pinned Blender. Unknown parts stay plain and are listed. No ornament is invented.
- [x] Compare with open photographs from matching viewpoints, by day and at night, on both renderers, in a study view that does not change the game.
- [x] The module exports one mesh in plaza metres on the mapped outline, its footprints as data, and its street fronts, so that the street card can place it without editing the module.
- [x] Report bytes, triangles, draws and memory, and say what was not measured.

## Evidence and handoff

Done on 23 December 2026. `tasks/evidence/DCC_22/README.md`. The module waits for the street card. The front gets no direct sun in the game. The wall on Simón Bolívar and the east end have no open photograph and stay plain. `carving.py` was placed over a CC BY-SA 4.0 photograph: Rodrigo should confirm that before a release. Not measured: frame time and phones.
