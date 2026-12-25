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

- [ ] The same pictures on both renderers, day, night and rain.
- [ ] Memory measured before and after.
- [ ] Run npm test.

## Evidence and handoff

Pending.
