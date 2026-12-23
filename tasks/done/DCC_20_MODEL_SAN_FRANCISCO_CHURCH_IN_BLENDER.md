# DCC_20 — Model the church of San Francisco in Blender

Milestone: A3
Depends on: DCC_18, QA_32
Priority: optional
Owner: iris-c
Writes: assets-source/blender/architecture/sanFrancisco, tools/blender/sanFrancisco, src/sanFrancisco, references/san-francisco, tests/dcc_20.test.mjs, tests/sanFranciscoChurch.test.mjs, tests/sanFranciscoIntegration.test.mjs, tests/sanFranciscoLayout.test.mjs, tests/portalStairs.test.mjs, tasks/evidence/DCC_20, tests/gen_02.test.mjs, tests/dcc_08.test.mjs
Blocked by: none

## Outcome

The church of San Francisco and its immediate stone neighbours on the square as a Blender model built by a script, in place of the present plaster boxes: coursed stone, the tower, the plain brick doorway that QA_32 asked for, and the front of the Third Order beside it. Asked for by Rodrigo on 23 December 2026.

## Acceptance

- [x] The script rebuilds the same file with the pinned Blender. Unknown parts stay plain and are listed. No ornament is invented.
- [x] Compare with the open photographs from matching viewpoints, by day and at night, on both renderers.
- [x] The walkable outline, names, doors, collision, camera, rain and residents keep working. Every changed outline is listed with its reason.
- [x] Report bytes, triangles, draws and memory before and after, and say what was not measured.

## Evidence and handoff

23 December 2026. [Report](../evidence/DCC_20/README.md). Church, Third Order front, the 1804 building and convent block accepted beside the photographs. `?sanfrancisco=old` shows the previous church. One invented arch and its footprint are gone. Not measured: frame time, phones.
