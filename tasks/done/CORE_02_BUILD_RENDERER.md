# CORE_02 — Build renderer

Milestone: A1
Depends on: CORE_01
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Establish WebGL2 and feature-detected WebGPU with fallback. Set real units, exposure, color management and resize handling.

## Acceptance

- [x] Force WebGPU unavailable and failed initialization. Both recover to WebGL2.
- [x] Compare a calibrated material scene across available renderers and pixel ratios.

## Evidence and handoff

2026-12-14 • Ran CAPTURE_DIR=tasks/evidence/CORE_02 npm test. Strict build and headless Chrome passed. [WebGPU](../evidence/CORE_02/auto1.png) and [WebGL 2](../evidence/CORE_02/missing1.png) matched at all three sampled pixels at equal DPR. Largest channel change across DPR 1 and 2 was 3/255. Missing GPU and rejected adapter both fell back. Both APIs unavailable showed Spanish guidance. No console errors.

Headless tests used software rendering support. Physical device performance remains unverified. Vite warns about the 661 kB JS chunk (182 kB gzip). Reassess during streaming work. Keep the calibration scene available for QA when adding ENV_01.
