# GEO_06 — Derive blocks and parcels

Milestone: A3
Depends on: GEO_05
Priority: optional
Owner: unassigned
Writes: tools/geo/blocks, tests/geo_06.test.mjs, tasks/evidence/GEO_06
Blocked by: none

## Outcome

Derive blocks and parcels for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [ ] Polygonize closed blocks using street boundaries. Exclude rights of way, courtyards, plazas, convent grounds and protected landmarks.
- [ ] Preserve verified footprints. Split gaps deterministically into street-facing lots with corner ownership and stable IDs. Mark inferred boundaries.
- [ ] Check overlaps, holes, access, minimum frontage and area balance. Render a plan distinguishing mapped, inferred and reserved areas.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_06/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
