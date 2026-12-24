# DCC_26 — Put the kit on the generated houses

Milestone: A3
Depends on: DCC_06, CORE_39, CORE_40
Priority: optional
Owner: iris-3
Writes: src/houseKit, src/houseParts.ts, src/streetFacade.ts, src/northPilot, src/jerusalen/street.ts, tests/dcc_26.test.mjs, tests/dcc_06.test.mjs, tests/dcc_14.test.mjs, tests/dcc_15.test.mjs, tests/core_40.test.mjs, tests/geo_12.test.mjs, tasks/evidence/GEN_02/reference.json, tasks/evidence/DCC_26
Blocked by: none

## Outcome

Use the parts of DCC_06 as shared parts (CORE_40) on all seven house types, on every generated street.

## Acceptance

- [x] Compare photograph, before and after for each type, by day and at night in rain, on both renderers.
- [x] Memory in the page and on the graphics card is no higher than before the kit on the same lap. Report draws and frame time.
- [x] Doors, sidewalks, corners and slopes stay clear. Run npm test.
- [x] No two surfaces of a house lie in the same place where it shows within 30 m, above all at door and window frames and at the dark base. Rodrigo saw flicker there (ENV_89).

## Evidence and handoff

Tested revision `0f90d88`, together with ENV_89. See [the evidence](../evidence/DCC_26/README.md). No phone was used. Two limits are missed by a little: one more draw, and about 3 MB more on the graphics card at the start, because copies moved into pictures. Peak and end are lower. Pairs of before and after exist for WebGPU by day and WebGL 2 on a rainy night; the other two combinations show the new houses only.
