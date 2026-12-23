# GEO_08 — Review the northern pilot

Milestone: A3
Depends on: GEO_07
Priority: optional
Owner: iris
Writes: tools/geo/pilot, tests/geo_08.test.mjs, tasks/evidence/GEO_08, src/northPilot, src/plaza.ts, src/crossStreets/build.ts, src/santaCatalina/build.ts, src/walk.ts
Blocked by: none

## Outcome

Review the northern pilot for the [downtown pilot](../GEOGRAPHY.md). Reserve additional shared or runtime paths before editing.

## Acceptance

- [x] Build an opt-in comparison with the authored district. Match views, lighting and routes to references and control on both renderers.
- [x] Walk and cycle both directions and cross between streets. Check stairs, drainage, door alignment, NPC grounding, sightlines, save anchors and campaign isolation.
- [x] Record per-sector pass or hold against agreed spatial and performance budgets, missing device checks and rollback results. Keep the default unchanged.

## Evidence and handoff

22 December 2026, commit 9f90591. [Report](../evidence/GEO_08/README.md). Open `/?play&north=study` and switch with N. Eleven of the fourteen lots stand on the existing wall line, without the GEO_07 forecourts. Three stay out because photographs define the houses there. The default city is byte-identical.

Both sectors pass the technical checks on WebGPU and WebGL 2. Adoption is on hold for Rodrigo's visual review and a physical phone. GEO_09 stays blocked until then.

Rodrigo reviewed the pilot the same day, approved continuing and asked for more two-storey houses on Ugarte and Zela ([GEO_11](../in-progress/GEO_11_RAISE_THE_GENERATED_HOUSES.md)). A physical phone check is still open.

Follow the [verification rules](../GEOGRAPHY.md#verification).
