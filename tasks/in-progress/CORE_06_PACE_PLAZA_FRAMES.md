# CORE_06 — Pace plaza animation frames

Milestone: A2P
Depends on: CORE_02, ENV_20
Priority: required
Owner: codex
Writes: src/main.ts, src/framePacing.ts, tests/frame-pacing.test.mjs, tools/frame-route.mjs, tasks/evidence/CORE_06
Blocked by: none

## Outcome

Correct the 30 fps ceiling in the plaza loop before ART_03 measures the enhanced scene. On a 60 Hz desktop, inspect the time between submissions while the fountain animates. Allow 60 fps on desktop and keep a 30 fps target for touch-first devices. Leave quality selection to CORE_05 and startup accounting to QA_10.

## Acceptance

- [ ] Test rounded timestamps, faster displays, hidden tabs, stalls and frozen captures. Avoid burst rendering on resume.
- [ ] Record matched daytime fountain, organ and dry and rainy night measurements and images on WebGPU and WebGL 2. Separate headless callback rates from hardware results.
- [ ] Verify the integrated game tests and record cost and limitations.

## Evidence and handoff

Pending
