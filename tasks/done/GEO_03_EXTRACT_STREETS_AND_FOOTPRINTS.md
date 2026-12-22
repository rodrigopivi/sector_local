# GEO_03 — Extract streets and footprints

Milestone: A3
Depends on: GEO_02
Priority: optional
Owner: codex
Writes: tools/geo/extract, tests/geo_03.test.mjs, tasks/evidence/GEO_03
Blocked by: none

## Outcome

Extract streets and footprints for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Pin the pilot boundary and licensed OSM snapshot with query, date, IDs and attribution. Preserve source IDs and access tags.
- [x] Export connected centerlines, footprint rings, holes, plazas and protected landmarks. Flag dangling nodes, duplicates and invalid polygons.
- [x] Compare street order, lengths and footprint coverage with REF_06 and Santa Catalina. Rebuild twice and compare hashes.

## Evidence and handoff

2026-12-22 • 5a2f25f • [Pilot map and audit](../evidence/GEO_03/README.md). 108 street/path ways, 543 buildings, 26 holes. Preserve one shared Plaza outline and review 11 interior endpoints. Offline rebuilds identical. node --test tests/geo_0*.test.mjs passed 10/10 on main, scope and board checks passed. GEO_05 awaits terrain.
