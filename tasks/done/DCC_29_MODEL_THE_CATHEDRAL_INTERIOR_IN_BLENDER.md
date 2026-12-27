# DCC_29 — Model the Cathedral interior in Blender

Milestone: A3
Depends on: DCC_28
Priority: optional
Owner: codex
Writes: assets-source/blender/architecture/nave, tools/blender/nave, src/nave.ts, src/naveMaterials.ts, src/cathedralModel/nave.json, tests/dcc_29.test.mjs, tasks/evidence/DCC_29
Blocked by: none

## Outcome

Redesign the Cathedral interior using the open references and migrate the full room to a scripted Blender scene and use its export in the game. Preserve the exterior, gameplay and ordinary visits. Treat all sizes as provisional.

## Acceptance

- [x] Improve the architecture, furnishings, surface detail and light against the photographs. Preserve the first migration pictures for comparison.

- [x] Rebuild the full interior with pinned Blender, compare two exports and document how to open it for editing.
- [x] Draw exported geometry for aisles, vaults, columns, floor, seating, lamps, chapels, sanctuary, altar and organ. Preserve the three entries, dry interior, lighting, seats, collision and camera.
- [x] Check the build, focused geometry tests, changed tests and smoke. Compare matched pictures on both renderers and record bytes, frame cost and limitations.

## Evidence and handoff

26 December 2026 • [evidence](../evidence/DCC_29/README.md) • 4503bc5c • Built and tested by Codex: changed tests 225 passed, 1 skipped, smoke passed. Merged by Claude without repeating the tests, as Rodrigo asked. The merged files are identical to the tested branch. No full suite and no phone run yet. Rodrigo reviews the room by hand. The model adds about 735 kB to the compressed startup download.
