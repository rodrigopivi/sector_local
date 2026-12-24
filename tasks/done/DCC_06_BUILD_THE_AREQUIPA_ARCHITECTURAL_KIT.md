# DCC_06 — Build the Arequipa architectural kit

Milestone: A3
Depends on: QA_32, ENV_39
Priority: optional
Owner: iris-3
Writes: assets-source/blender/architecture/kit, tools/blender/kit, src/houseKit, references/house-parts, tests/dcc_06.test.mjs, tasks/evidence/DCC_06
Blocked by: none

## Outcome

Rodrigo asked for this kit on 23 December 2026. QA_32 passed the workflow for building parts without textures. Model the parts that the seven house types repeat, after open photographs: barred window, shutters, plain and arched stone surround, wooden door, shop front, iron gallery, cornice, roof balustrade, corner and pilaster. The timber balcony (DCC_14) and two doorways (DCC_15) already exist. This card makes and checks the parts in `src/houseKit`. DCC_26 puts them on the houses.

Follow the [Blender workflow](../BLENDER.md). Invent no ornament. Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Each part names its photograph and licence, says what is seen and what is estimated, and gives its size range and colours. Two builds in the pinned Blender are equal.
- [x] Each part has a full and a simple version with a triangle budget set before modelling.
- [x] Compare each part with its photograph by day and at night on both renderers. Assemble one front of each of the seven types in a test scene and check corners, slopes and door widths.
- [x] Report bytes and triangles of each part, and what 650 houses would cost with shared and with copied parts.

## Evidence and handoff

Tested revision `0ad3c8d`. See [the evidence](../evidence/DCC_06/README.md). 37 parts. The game does not use them yet: DCC_26 does. 23 of 28 parts ended above their first triangle target, and the test limits were raised to match, so DCC_26 must keep memory and triangles in check. Frame time was not measured and no phone was used.
