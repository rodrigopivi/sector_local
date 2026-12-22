# GEO_04 — Build the terrain surface

Milestone: A3
Depends on: GEO_02
Priority: optional
Owner: codex
Writes: tools/geo/terrain, tests/geo_04.test.mjs, tasks/evidence/GEO_04
Blocked by: none

## Outcome

Build the terrain surface for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Normalize permitted elevation samples and breaklines. Flag outliers and gaps. Where evidence is insufficient retain explicit provisional grades.
- [x] Generate a continuous height sampler and export longitudinal profiles along both streets. Compare held-out heights where available and report uncertainty.
- [x] Test shared edges, missing samples and drainage direction. Keep steps, thresholds and curb detail separate from interpolated terrain.

## Evidence and handoff

2026-12-22 • 508434d • [Northern terrain grid and profiles](../evidence/GEO_04/README.md). Provisional grades only, no surveyed elevations. node tools/geo/terrain/build.mjs reproduced profiles on main, node --test tests/geo_*.test.mjs passed 15/15, scope and board checks passed. GEO_05 can use the bounded sampler.
