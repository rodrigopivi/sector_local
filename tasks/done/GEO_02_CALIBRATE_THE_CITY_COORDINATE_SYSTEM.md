# GEO_02 — Calibrate the city coordinate system

Milestone: A3
Depends on: GEO_01, REF_01, REF_06
Priority: optional
Owner: codex
Writes: tools/geo/coordinates, tests/geo_02.test.mjs, tasks/evidence/GEO_02
Blocked by: none

## Outcome

Calibrate the city coordinate system for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Define versioned forward and inverse transforms into the fountain frame with explicit units, axis order and height offset.
- [x] Fit distributed control points and report independent checkpoint errors in metres at the plaza and northern junctions. Set tolerances before fitting.
- [x] Test round trips, reversed axes and missing datum. Exclude unreliable layers and retain the current gate and spawn anchors.

## Evidence and handoff

2026-12-22 • daeea36 • [Frame and residuals](../evidence/GEO_02/README.md). Retain fountain frame for GEO_03, hold CAD placement (3/5 checkpoints within 2 m). check-plan.mjs reproduced the result on main, node --test tests/geo_0*.test.mjs passed 5/5, scope and board checks passed. Vertical offset unavailable.
