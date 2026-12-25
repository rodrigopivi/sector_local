# CORE_47 — Stop smoothing the canvas twice

Milestone: A3
Depends on: ENG_01, MOD_20
Priority: optional
Owner: iris
Writes: src/renderer.ts, tools/residents/lineup.ts, tools/residents/studio.ts, tests/core_47.test.mjs, tasks/evidence/CORE_47
Blocked by: none

## Outcome

[ENG_01](../evidence/ENG_01/README.md): the canvas is made with four samples although the city is drawn into a texture and then copied. That looks like 166 MB for nothing.

## Acceptance

- [x] The same pictures on both renderers, day, night and rain.
- [x] Memory measured before and after.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `3c93db2`. [Evidence](../evidence/CORE_47/README.md). 90 of 90 pictures identical, 166 MB less graphics memory on computers. Browser tests 54 of 54, unit tests 1349 pass, 7 skipped, and `capture`, whose Chrome hung, passes 7 of 7 alone. Phones were not measured; nothing changes there.
