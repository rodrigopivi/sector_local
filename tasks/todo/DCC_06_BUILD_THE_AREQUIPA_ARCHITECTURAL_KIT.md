# DCC_06 — Build the Arequipa architectural kit

Milestone: A3
Depends on: QA_32, ENV_39, CORE_40
Priority: optional
Owner: unassigned
Writes: assets-source/blender/architecture/kit, tools/blender/kit, src/northPilot, tests/dcc_06.test.mjs, tasks/evidence/DCC_06
Blocked by: none

## Outcome

Rodrigo asked for this kit on 23 December 2026. QA_32 passed the workflow for building parts without textures. Model the parts that the seven house types repeat, after open photographs, and use them on all of them: barred window, shutters, plain and arched stone surround, wooden door, shop front, iron gallery, cornice, roof balustrade, corner and pilaster. The timber balcony (DCC_14) and two doorways (DCC_15) already exist. Parts are shared copies (CORE_40).

Follow the [Blender workflow](../BLENDER.md). Invent no ornament. Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Each part names its photograph and licence, says what is seen and what is estimated, and gives its size range and colours. Two builds in the pinned Blender are equal.
- [ ] Each part has a full and a simple version with a triangle budget set before modelling.
- [ ] All seven house types use the kit. Compare photograph, before and after for each type, by day and at night in rain, on both renderers. Check corners, slopes and door widths.
- [ ] Memory in the page and on the graphics card is no higher than before the kit on the same lap. Report draws and frame time.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_06/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
