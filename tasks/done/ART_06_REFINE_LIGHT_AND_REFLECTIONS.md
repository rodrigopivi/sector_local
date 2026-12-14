# ART_06 — Refine light and reflections

Milestone: A2P
Depends on: ENV_10, ENV_11, ENV_12, ENV_13
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Balance indirect light, shadow contact, distant haze, water, polished floors and local lamps across the four moods. Add a dry night preview for the rain comparison.

## Acceptance

- [x] Pair Misti with 033, the lit fountain and tower with 416 and 417, and the nave with 616. Add matched night views of the fountain and Cathedral to the capture matrix.
- [x] Verify fixture falloff, highlight rolloff, shadow stability and readable details in the dark arcades and nave. Keep stone neutral enough to recognize between moods.
- [x] Walk the threshold under changing light. Check for reflection leaks, popping and exposure jumps on both backends. Record a lower-cost fallback for reflections.

## Evidence and handoff

14 December 2026 · [Lighting comparisons](../evidence/ART_06/index.html) · [Review, commands and limits](../evidence/ART_06/README.md)

Added Noche in src/lighting.ts, local lighting in src/fixtureLight.ts, the Torre y pileta view in src/tour.ts and the environment fallback in src/main.ts and src/fountain.ts. Expanded tools/capture.mjs and added tools/check-threshold.mjs. All 18 tests passed, with 64 exact repeated lighting pairs and 22 exact entrance and exit pairs across WebGPU and WebGL 2.

Use the dry Noche views for FX_04. The original dawn fountain mismatch remains recorded for QA_09.
