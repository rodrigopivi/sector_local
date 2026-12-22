# GEO_05 — Generate connected streets

Milestone: A3
Depends on: GEO_03, GEO_04
Priority: optional
Owner: codex
Writes: tools/geo/streets, tests/geo_05.test.mjs, tasks/evidence/GEO_05
Blocked by: none

## Outcome

Generate connected streets for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Solve shared junction elevations and graded street sections including crossings, curbs, ramps and sidewalks. Preserve reviewed walking widths.
- [x] Check continuous joins in both directions at Moral, Ugarte and Zela. Compare slopes and clearances against the current routes.
- [x] Derive walk, bicycle and collision surfaces from the same sections. Test corners, passage bypass and landmark approaches for gaps or unintended steps.

## Evidence and handoff

2026-12-22 • 1b489f6 • [Northern streets](../evidence/GEO_05/README.md). Three graded connections, six welded joins, shared floor and provisional OBJ. Generated Zela transitions blend the park datum. node tools/geo/streets/build.mjs reproduced plan and report on main, node --test tests/geo_*.test.mjs passed 23/23, scope and board clean. Offline only. GEO_06 may trace the interior blocks.
