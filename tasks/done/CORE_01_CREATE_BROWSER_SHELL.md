# CORE_01 — Create browser shell

Milestone: A1
Depends on: none
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Set up strict TypeScript, Vite, Three.js, a lockfile, type checks, test commands and static build.

## Acceptance

- [x] A fresh install starts a resizable canvas and builds dist with relative paths.
- [x] Serve under a nested path with no console errors. Document commands.

## Evidence and handoff

2026-12-14 • [Run instructions](../../README.md) · [Desktop capture](../evidence/CORE_01/preview.png) · [Chrome test](../../tests/shell.test.mjs)

Clean npm ci --offline succeeded. Added the WebGPU type declarations to tsconfig after the first type check failed. npm test then passed twice including strict checks, production build, /games/aqp/ at 1280×720, 390×844 and 844×390 with DPR 2, and simulated missing WebGL 2. No page or console errors. Headless Chrome viewport tests only. CORE_02 replaces the temporary calibration renderer.
