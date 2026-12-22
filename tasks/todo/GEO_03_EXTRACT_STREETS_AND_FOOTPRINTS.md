# GEO_03 — Extract streets and footprints

Milestone: A3
Depends on: GEO_02
Priority: optional
Owner: unassigned
Writes: tools/geo/extract, tests/geo_03.test.mjs, tasks/evidence/GEO_03
Blocked by: none

## Outcome

Extract streets and footprints for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [ ] Pin the pilot boundary and licensed OSM snapshot with query, date, IDs and attribution. Preserve source IDs and access tags.
- [ ] Export connected centerlines, footprint rings, holes, plazas and protected landmarks. Flag dangling nodes, duplicates and invalid polygons.
- [ ] Compare street order, lengths and footprint coverage with REF_06 and Santa Catalina. Rebuild twice and compare hashes.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_03/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
