# GEO_07 — Generate graded building frontages

Milestone: A3
Depends on: GEO_06, GEN_13, ENV_39
Priority: optional
Owner: codex
Writes: tools/geo/frontages, tests/geo_07.test.mjs, tasks/evidence/GEO_07
Blocked by: none

## Outcome

Generate graded building frontages for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Map parcels to seeded GEN definitions and existing architectural families. Honor explicit landmark, door and mission overrides.
- [x] Build two distinct sloping blocks with level thresholds, adaptive bases, stairs and accessible routes. Check doors, corners and collision.
- [x] Compare repeatability, variation, draw calls and bytes. Demonstrate procedural fallback with no Blender dependency. Use DCC_06 only after architectural approval.

## Evidence and handoff

22 December 2026 • 1cf51d2 • [Evidence](../evidence/GEO_07/README.md). Two offline blocks, 14 seeded lots, five stair pairs, level entries and ramp probes. 30 geography tests passed on main. Headless WebGL 2 draws fell from 14 to 2 per block with identical inspection views. Hold adoption pending GEO_08.
