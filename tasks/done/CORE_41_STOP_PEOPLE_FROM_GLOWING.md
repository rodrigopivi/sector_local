# CORE_41 — Stop people from glowing

Milestone: A3
Depends on: CORE_38
Priority: optional
Owner: iris
Writes: src/pedestrians.ts, tests/core_41.test.mjs, tasks/evidence/CORE_41
Blocked by: none

## Outcome

Rodrigo saw pedestrians with bodies like lamps. CORE_38 gives the body of a person who is far away to the next one. The colours of some people are kept as whole numbers and those of others as half floats. Three keeps the first format for a mesh, so it reads the new colours as light thousands of times too strong. Use a body again only for a person whose shapes have the same format.

## Acceptance

- [x] After many people come and go, every drawn mesh keeps the format it was first drawn with.
- [x] Pictures of the same streets before and after, day and night. Nobody glows.
- [x] The number of meshes stays bounded on the lap of CORE_39. Run npm test.

## Evidence and handoff

Tested revision decef55. See [the evidence](../evidence/CORE_41/README.md). The lap was not repeated; the number of meshes is checked by the unit test.
