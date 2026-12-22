# GEO_07 — Generate graded building frontages

Milestone: A3
Depends on: GEO_06, GEN_13, ENV_39
Priority: optional
Owner: unassigned
Writes: tools/geo/frontages, tests/geo_07.test.mjs, tasks/evidence/GEO_07
Blocked by: none

## Outcome

Generate graded building frontages for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [ ] Map parcels to seeded GEN definitions and existing architectural families. Honor explicit landmark, door and mission overrides.
- [ ] Build two distinct sloping blocks with level thresholds, adaptive bases, stairs and accessible routes. Check doors, corners and collision.
- [ ] Compare repeatability, variation, draw calls and bytes. Demonstrate procedural fallback with no Blender dependency. Use DCC_06 only after architectural approval.

## Evidence and handoff

Pending. Record inputs, revision, commands, comparisons, uncertainties and next decision in tasks/evidence/GEO_07/README.md. Follow the [verification rules](../GEOGRAPHY.md#verification).
