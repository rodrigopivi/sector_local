# ART_02 — Light plaza

Milestone: A2
Depends on: ENV_03, ENV_04, ENV_05, ENV_06, ENV_07, ENV_08
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Author sunrise, darkening afternoon, dusk and eruption lighting on one map. Tune HDRI, cascaded shadows, SSAO, bloom and haze.

## Acceptance

- [x] Capture each mood inside and outside with consistent stone color and readable details.
- [x] Transitions interpolate without flashes, shadow jumps or duplicate scenery.

## Evidence and handoff

14 December 2026 · [Lighting review and limitations](../evidence/ART_02/README.md)

Added four live lighting states in src/lighting.ts. The plaza, fountain, skyline and nave share one scene. Updated renderer, main, controls, tests/plaza.test.mjs, tools/capture.mjs and README.

npm test passed 12/12 including the live transition and return path. QA_DIR=tasks/evidence/ART_02 node tools/capture.mjs matched all 32 targeted lighting pairs. Full capture failed on desktop Municipalidad only (91/92 matched). Preserved both frames for investigation. The build totals 28,495,482 bytes. ART_03 should measure postprocessing cost, compare thin edges and track intermittent frame variation.
