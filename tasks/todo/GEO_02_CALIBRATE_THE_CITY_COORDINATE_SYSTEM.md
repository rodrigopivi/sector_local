# GEO_02 — Calibrate the city coordinate system

Milestone: A3
Depends on: GEO_01, REF_01, REF_06
Priority: optional
Owner: unassigned
Writes: tools/geo/coordinates, tests/geo_02.test.mjs, tasks/evidence/GEO_02
Blocked by: none

## Outcome

Calibrate the city coordinate system for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [ ] Define versioned forward and inverse transforms into the fountain frame with explicit units, axis order and height offset.
- [ ] Fit distributed control points and report independent checkpoint errors in metres at the plaza and northern junctions. Set tolerances before fitting.
- [ ] Test round trips, reversed axes and missing datum. Exclude unreliable layers and retain the current gate and spawn anchors.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_02/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
