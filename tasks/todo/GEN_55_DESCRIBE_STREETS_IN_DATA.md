# GEN_55 — Describe streets and the map in data files

Milestone: A3
Depends on: GEN_54
Priority: optional
Owner: unassigned
Writes: content/streets, content/schema/streets.v1.schema.json, src/generative/streets, src/bolivar, src/blocks.ts, src/rain.ts, src/places.ts, tools/streets, tests/gen_55.test.mjs, tasks/evidence/GEN_55
Blocked by: none

## Outcome

A new street needs changes in about ten code files: walls, sidewalks, level, collision, people, rain, lamps, what is drawn and the debug menu. Describe a street once in JSON (line from OpenStreetMap, widths, levels, corners, ends, lamps, people) and derive the rest. Move the Bolívar grid first, because it already works from a list of points. Bridges, stairs, the river and landmarks stay in code.

## Acceptance

- [ ] The Bolívar grid from JSON is identical to today: geometry, collision, rain and routes.
- [ ] Add one short new street with data only, and walk and cycle it in rain and at night.
- [ ] Mistakes such as a street that crosses a house, a step in the level or an open end are refused with a clear message. Credit OpenStreetMap (ODbL).
- [ ] Decide with numbers whether the older streets should follow, and list what still needs code.

## Evidence and handoff

Pending.
