# GEN_60 — Open a sloping street from data

Milestone: A3
Depends on: GEN_59, ENV_87
Priority: optional
Owner: claude
Writes: content/streets, packages/world-builder, src/dataStreets, src/marina/build.ts, src/chili/far.ts, src/blocks.ts, src/debug, tests, tasks/evidence/GEN_60
Blocked by: none

## Outcome

GEN_59 opened three level streets from data. Calle Palacio Viejo goes on west and falls about 14 m to the edge of La Marina. Open it by changing its record, to learn whether data streets work on a slope: ground, doors, houses, walking, cycling, people and rain. Whatever needs code is written once for every data street. The street ends at a rail above La Marina, because the avenue itself stops at Z 88.

The line comes from the OpenStreetMap extract in `references/expansion` (ODbL 1.0). The heights are invented and follow the hillside of ENV_87.

## Acceptance

- [x] The street falls without a step and is walked and ridden both ways. The rail holds.
- [x] No house floats, no doorstep is buried or hangs, and the older hillside stays out of the street.
- [x] People, rain and lamps follow the slope, on WebGPU and WebGL 2.
- [x] The level streets of GEN_59 are unchanged.
- [x] What needed code is listed.
- [x] Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/GEN_60/README.md) • e7c9b87a • One changed record opened the slope. Four general repairs or additions in code are listed in the evidence. Sidewalks with steps and a joint with La Marina are not tried. Next consumer: GEN_55.
