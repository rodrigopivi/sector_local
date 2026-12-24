# CORE_43 — Hide the change of house detail

Milestone: A3
Depends on: DCC_26, DCC_27
Priority: optional
Owner: iris
Writes: src/houseParts.ts, src/houseKit, src/cathedralModel/cathedral.ts, tests/core_43.test.mjs, tests/dcc_26.test.mjs, tests/core_40.test.mjs, tasks/evidence/CORE_43
Blocked by: none

## Outcome

Rodrigo sees the houses change some details when walking or running towards them. Full parts replace the simple ones at 12 m, where a house fills the screen. Change earlier, or more softly, so that it is not noticed.

## Acceptance

- [ ] Pictures of the same view just before and after the change, with the size of the difference, for the old and the new distance.
- [ ] A choice of distance with its cost in triangles, frame time and memory on the lap of CORE_39, both renderers, phone settings.
- [ ] Phone settings may keep a shorter distance than the computer. Say which one each quality uses.
- [ ] Run npm test.

## Evidence and handoff

Pending.
