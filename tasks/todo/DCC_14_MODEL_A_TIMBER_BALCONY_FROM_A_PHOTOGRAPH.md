# DCC_14 — Model a timber balcony from a photograph

Milestone: A3
Depends on: GEO_12, QA_32
Priority: optional
Owner: unassigned
Writes: assets-source/blender/architecture/kit, tools/blender/kit, src/northPilot, src/streetFacade.ts, src/jerusalen/build.ts, tests/dcc_14.test.mjs, tests/geo_12.test.mjs, tasks/evidence/DCC_14
Blocked by: none

## Outcome

Rodrigo approved shared Blender pieces for the generated houses on 23 December 2026, copied only from photographs. Start with one: the long timber balcony on Mercaderes in `references/mercaderes/timber.jpg`. Use it on the `timber` houses of the generator. A stone doorway follows only when a photograph of a plain, repeatable one exists. The doorway of Casa Tristán del Pozo belongs to that house alone.

## Acceptance

- [ ] List each part of the piece with what the photograph shows, and what is estimated. No ornament without a source.
- [ ] The piece is built by a script with the pinned Blender, the same bytes twice, and repeats along any width without a seam. The game builds and runs without Blender.
- [ ] Pictures of the same houses before and after, by day and at night on both renderers. Compare triangles, draws and memory. Keep the present balcony behind a switch until Rodrigo has judged it. Run npm test.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/DCC_14/README.md`.
