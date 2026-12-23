# DCC_16 — Model the outside of La Compañía

Milestone: A3
Depends on: DCC_15, REF_16
Priority: optional
Owner: iris
Writes: assets-source/blender/architecture/compania, tools/blender/compania, src/compania, tests/dcc_16.test.mjs, tasks/evidence/DCC_16
Blocked by: none

## Outcome

General Morán cannot open without the church that stands on it. Build the front, tower, stepped walls, side door and yard railing in Blender from the open photographs and sizes in REF_16.

## Acceptance

- [x] Build in the pinned Blender twice with the same result, in plaza metres on the mapped footprint. Copy no ornament the photographs do not show.
- [x] Keep the carved fields as separate named parts, so the carving can be added once Rodrigo chooses how it is made. Until then the report calls the front unfinished.
- [x] Compare with the photographs from the same viewpoints. Report triangles and size. Placing the church in the game belongs to the card that opens the street.

## Evidence and handoff

23 December 2026, commit 7a4d83f. [Report](../evidence/DCC_16/README.md). Walls, tower, portal, side door, yard and railing are modelled at 17,751 triangles. The front is unfinished: its carving waits for Rodrigo's choice of method. The church is not in the game yet. 1,105 tests passed, 7 skipped. Frame time was not measured.
