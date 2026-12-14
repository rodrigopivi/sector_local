# FX_04 — Preview night rain

Milestone: A2P
Depends on: ART_06
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Build a switchable dry and rainy night comparison in the plaza study. Share the visual effect with FX_01. Story triggers, audio and the decision to ship rain stay in A3.

## Acceptance

- [x] Capture paired dry and wet night frames from Pileta, Pórtico, Bóvedas and Nave. Show joint-broken reflections, sparse rain and puddle ripples on exposed paving.
- [x] Cross each doorway and arcade boundary. Verify sheltered paving stays mostly dry, the nave has no rain and the organ remains readable.
- [x] Measure incremental GPU time and bytes and verify disabling rain restores the dry scene without reloading. Keep a dry fallback on constrained devices.

## Evidence and handoff

14 December 2026 · [Dry and rain viewer](../evidence/FX_04/index.html) · [Measurements and limitations](../evidence/FX_04/README.md)

Added the on-demand effect in src/rain.ts and wired Noche and Lluvia into the plaza. Production build, 19 tests and tools/check-rain.mjs passed. All 12 dry captures restored exactly. Nave and Órgano stayed unchanged. Reviewed three doors and three arcade crossings on both renderers. The viewer passed at 390 and 1280 px. The median WebGPU difference was +0.79 ms across sampled views. Physical phone cost remains unverified. Reuse the effect in FX_01 for later story integration.
