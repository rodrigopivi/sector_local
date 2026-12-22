# GEO_06 — Derive blocks and parcels

Milestone: A3
Depends on: GEO_05
Priority: optional
Owner: codex
Writes: tools/geo/blocks, tests/geo_06.test.mjs, tasks/evidence/GEO_06
Blocked by: none

## Outcome

Derive blocks and parcels for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Polygonize closed blocks using street boundaries. Exclude rights of way, courtyards, plazas, convent grounds and protected landmarks.
- [x] Preserve verified footprints. Split gaps deterministically into street-facing lots with corner ownership and stable IDs. Mark inferred boundaries.
- [x] Check overlaps, holes, access, minimum frontage and area balance. Render a plan distinguishing mapped, inferred and reserved areas.

## Evidence and handoff

2026-12-22 • 4698cd3 • [Plan and coverage checks](../evidence/GEO_06/README.md). Two blocks, 68 mapped masks, 14 inferred lots and 23 source conflicts for review. Offline build.py and check.py passed, identical JSON and SVG on main. node --test tests/geo_*.test.mjs passed 26/26. Scope and board clean. GEO_07 may study proposed frontages.
