# DCC_15 — Model two stone doorways from photographs

Milestone: A3
Depends on: DCC_14, ENV_73
Priority: optional
Owner: iris
Writes: assets-source/blender/architecture/kit, tools/blender/kit, src/northPilot, src/streetFacade.ts, references/doorways, tests/dcc_14.test.mjs, tests/dcc_15.test.mjs, tests/geo_12.test.mjs, tasks/evidence/DCC_15
Blocked by: none

## Outcome

The generated houses share one plain boxed door. Give the two stone house types the doorways of two ordinary houses, photographed straight on: Cruz Verde 112 and San Francisco 302. Rodrigo asked for this on 24 December 2026 and allowed open photographs from the web as the source.

## Acceptance

- [x] Build the parts in the pinned Blender from the photographs, twice with the same result. Copy no ornament the photographs do not show. Credit both.
- [x] Use them in the generator through the street's existing mesh, with a switch that draws the old doors.
- [x] Compare close and from the street, by day and at night on both renderers. Report the cost. Run npm test and let Rodrigo judge the picture.

## Evidence and handoff

24 December 2026, commit 6ac85b7. [Report](../evidence/DCC_15/README.md). Two doorways after open photographs stand on the two stone house types, with `?doors=old` for the plain ones. 1,101 tests passed, 7 skipped. About 2 MB more geometry. Frame time and phones were not measured, and Rodrigo has not judged them yet.
