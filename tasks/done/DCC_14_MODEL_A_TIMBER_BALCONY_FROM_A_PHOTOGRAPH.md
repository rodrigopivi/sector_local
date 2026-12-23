# DCC_14 — Model a timber balcony from a photograph

Milestone: A3
Depends on: GEO_12, QA_32
Priority: optional
Owner: iris
Writes: assets-source/blender/architecture/kit, tools/blender/kit, src/northPilot, src/streetFacade.ts, src/jerusalen/build.ts, tests/dcc_14.test.mjs, tests/geo_12.test.mjs, tasks/evidence/DCC_14
Blocked by: none

## Outcome

Rodrigo approved shared Blender pieces for the generated houses on 23 December 2026, copied only from photographs. Start with one: the long timber balcony on Mercaderes in `references/mercaderes/timber.jpg`. Use it on the `timber` houses of the generator. A stone doorway follows only when a photograph of a plain, repeatable one exists. The doorway of Casa Tristán del Pozo belongs to that house alone.

## Acceptance

- [x] List each part of the piece with what the photograph shows, and what is estimated. No ornament without a source.
- [x] The piece is built by a script with the pinned Blender, the same bytes twice, and repeats along any width without a seam. The game builds and runs without Blender.
- [x] Pictures of the same houses before and after, by day and at night on both renderers. Compare triangles, draws and memory. Keep the present balcony behind a switch until Rodrigo has judged it. Run npm test.

## Evidence and handoff

23 December 2026, commit 8bbb787. [Report](../evidence/DCC_14/README.md). Fourteen generated houses carry the modelled balcony, with `?balcony=old` for the plain one. About 7,000 triangles and 0.4 MB each. 1,086 tests passed, 7 skipped. Frame time and phones were not measured, and Rodrigo has not judged it yet. The stone doorway waits for a photograph of a plain one.
