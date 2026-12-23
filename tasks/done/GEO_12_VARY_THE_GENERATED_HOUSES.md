# GEO_12 — Vary the generated houses

Milestone: A3
Depends on: GEO_11, ENV_69
Priority: optional
Owner: iris
Writes: src/northPilot, src/sanFrancisco/frontages.ts, src/streetFacade.ts, src/jerusalen/build.ts, tests/geo_12.test.mjs, tests/geo_08.test.mjs, tests/env_69.test.mjs, tasks/evidence/GEO_12
Blocked by: none

## Outcome

Rodrigo chose this first step on 23 December 2026. The generator has three house types and four wall colours, and serves 55 houses on Jerusalén, Moral, Ugarte, Zela and Santa Catalina. Add types, colours, openings and balconies taken from the street photographs in `references/`, before the next block uses it.

## Acceptance

- [x] List what the photographs show and name the picture behind each new type or colour. Invent no ornament and use no real business names.
- [x] Neighbouring houses differ, and the same input still gives the same house. Houses outside the generator do not change.
- [x] Compare both streets before and after, by day and at night, on both renderers. Report triangles, draws and geometry size. Run npm test.

## Evidence and handoff

23 December 2026, commit bda211d. [Report](../evidence/GEO_12/README.md). Seven house types after the photographs, on Jerusalén, Moral east and the eleven northern lots. Jerusalén's houses went from 141,362 to 96,070 triangles. 1,069 tests passed, 0 failed, 7 skipped. Frame time and phones were not measured, and Rodrigo has not judged the pictures yet.
