# GEO_01 — Audit downtown map sources

Milestone: A3
Depends on: none
Priority: optional
Owner: unassigned
Writes: tools/geo/audit, tests/geo_01.test.mjs, tasks/evidence/GEO_01
Blocked by: none

## Outcome

Audit downtown map sources for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [ ] Inventory the DWG version, layers, units, bounds, coordinate system, vertical datum, spot heights and contour intervals. Distinguish real Z values from flat labels.
- [ ] Compare sample entities with the original drawing and document conversion losses, unknowns and a reproducible offline extraction path.
- [ ] Record provenance, hashes, attribution and permitted uses per source. Decide separately on plan and elevation use. Specify fallback inputs for any hold.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_01/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
