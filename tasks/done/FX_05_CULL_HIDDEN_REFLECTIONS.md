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

- [x] Test interior and exterior camera angles, including all three doors and conservatively handling uncertainty.
- [x] Compare matched stills, doorway crossings and dry restoration on both renderers.
- [x] Measure WebGPU passes and timing, bytes and limitations before and after. Run the game suite.

## Evidence and handoff

14 December 2026 · Integrated f6bed2b in 6f9ce54. [Gallery](../evidence/FX_05/index.html) and [measurement and comparison notes](../evidence/FX_05/README.md).

npm test passed 40 tests. The merge matched the tested tree, and node --test tests/rain.test.mjs passed both checks again. node tools/check-rain.mjs --check-culling confirmed a saved pass in Nave and Órgano with all three doors retaining reflections. Both gallery widths decoded 132 images. WebGPU matched 33/33 pairs. WebGL 2 matched 6/33 with both render patterns observed on both revisions. QA_03 should revisit the drift and check motion. ART_03 retains hardware timing.
