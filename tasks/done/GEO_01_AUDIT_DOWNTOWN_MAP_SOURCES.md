# GEO_01 — Audit downtown map sources

Milestone: A3
Depends on: none
Priority: optional
Owner: codex
Writes: tools/geo/audit, tests/geo_01.test.mjs, tasks/evidence/GEO_01
Blocked by: none

## Outcome

Audit downtown map sources for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Inventory the DWG version, layers, units, bounds, coordinate system, vertical datum, spot heights and contour intervals. Distinguish real Z values from flat labels.
- [x] Compare sample entities with the original drawing and document conversion losses, unknowns and a reproducible offline extraction path.
- [x] Record provenance, hashes, attribution and permitted uses per source. Decide separately on plan and elevation use. Specify fallback inputs for any hold.

## Evidence and handoff

2026-12-22 • 07a417b • [DWG audit](../evidence/GEO_01/README.md). LibreDWG JSON and DXF matched 9,290 flat contour points and eight plaza vertices. Hold CAD adoption pending calibration and rights. GEO_02 retains OSM anchors. node --test tests/geo_01.test.mjs passed 2/2 on main, inventory reproduced, scope and board checks passed. Offline only.
