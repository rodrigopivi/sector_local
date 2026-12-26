# ENV_71 — Dress Jerusalén from the photographs

Milestone: A3
Depends on: ENV_69, GEN_54, GEN_55
Priority: optional
Owner: unassigned
Writes: content/streets/jerusalen, src/dataStreets, src/jerusalen, src/vehicles/surface.ts, src/sanFrancisco/traffic.ts, references/expansion/jerusalen, tests/env_71.test.mjs, tasks/evidence/ENV_71
Blocked by: Rodrigo's 44 photographs of Jerusalén and Moral.

## Outcome

Replace the invented fronts of ENV_69 with the real sequence of doors, windows, heights and colours from the photo walk in [REF_15](../evidence/REF_15/PHOTOS.md). Correct sidewalk widths and the slope where the pictures show them.

This replaces every front, so it is the moment to move this part of Jerusalén to `world-builder`: the fronts become `lot` and `house` records in [content/streets](../../content/streets/README.md). Remove the older rules for these fronts in the same card.

## Acceptance

- [ ] Record for every front what a photograph shows and what is still invented. Keep the originals private and out of version control.
- [ ] Match the SUNAT corner, the six-storey building on Moral and the corner fronts first. Compare game and photograph from the same position.
- [ ] Treat the new road as cobbles for bicycles. Bring the cars on Moral from Jerusalén if the pictures confirm the direction.
- [ ] Try the street together with `?sectors`. Run the [checks for one card](../../AGENTS.md#tests), and measure frame time with a method that can switch versions in one session.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ENV_71/README.md`.
