# FX_05 — Skip hidden plaza reflections

Milestone: A2P
Depends on: FX_04, CORE_06
Priority: required
Owner: codex
Writes: src/rain.ts, src/plaza.ts, src/rainVisibility.ts, tests/rain.test.mjs, tools/check-rain.mjs, tasks/evidence/FX_05
Blocked by: none

## Outcome

FX_04 reported a full reflection pass inside the Cathedral. Skip it where the wet plaza is hidden. Preserve doorway reflections, the dry path and lower-cost rendering. Give ART_03 a measured comparison.

## Acceptance

- [ ] Test interior and exterior camera angles, including all three doors and conservatively handling uncertainty.
- [ ] Compare matched stills, doorway crossings and dry restoration on both renderers.
- [ ] Measure WebGPU passes and timing, bytes and limitations before and after. Run the game suite.

## Evidence and handoff

Pending
