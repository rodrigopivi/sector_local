# GEO_04 — Build the terrain surface

Milestone: A3
Depends on: GEO_02
Priority: optional
Owner: unassigned
Writes: tools/geo/terrain, tests/geo_04.test.mjs, tasks/evidence/GEO_04
Blocked by: none

## Outcome

Build the terrain surface for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [ ] Normalize permitted elevation samples and breaklines. Flag outliers and gaps. Where evidence is insufficient retain explicit provisional grades.
- [ ] Generate a continuous height sampler and export longitudinal profiles along both streets. Compare held-out heights where available and report uncertainty.
- [ ] Test shared edges, missing samples and drainage direction. Keep steps, thresholds and curb detail separate from interpolated terrain.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_04/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
