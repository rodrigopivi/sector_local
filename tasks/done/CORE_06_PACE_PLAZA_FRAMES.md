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

- [x] Test rounded timestamps, faster displays, hidden tabs, stalls and frozen captures. Avoid burst rendering on resume.
- [x] Record matched daytime fountain, organ and dry and rainy night measurements and images on WebGPU and WebGL 2. Separate headless callback rates from hardware results.
- [x] Verify the integrated game tests and record cost and limitations.

## Evidence and handoff

14 December 2026 · Integrated 3a7f61c in 426428a. [Timing and images](../evidence/CORE_06/index.html) · [Method and limitations](../evidence/CORE_06/README.md).

npm test passed 39 tests. The merged tree matched the tested branch and node --test tests/frame-pacing.test.mjs passed all four checks on main. The two runs of node tools/frame-route.mjs gave 12 identical before and after image pairs. Verified both gallery widths. Headless submissions reached about 60/s on desktop and 30/s with coarse pointer emulation. The minified entry grew by 398 bytes. ART_03 retains physical hardware measurement and QA_10 must be repeated on the combined build.
