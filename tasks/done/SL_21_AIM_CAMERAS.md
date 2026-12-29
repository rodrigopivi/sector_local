# SL_21 — On-foot camera modes

Milestone: A3
Depends on: SL_18, UI_03
Priority: required
Owner: codex
Writes: src/aimCamera.ts, src/follow.ts, src/walk.ts, src/style.css, src/cities/arequipa/opening.ts, src/generative/capabilities/index.ts, tests/sl_21.test.mjs, tasks/evidence/SL_21, README.md
Blocked by: none

## Outcome

Provide reusable shoulder and eye views for the opening and later missions, with a separate unrestricted camera study.

## Acceptance

- [x] Blend third, OTS and FPS with shoulder swap, independent movement, collision, adjustable FOV, zoom and sensitivity, and immediate reduced motion.
- [x] Use the campaign gear and forced perspective rules. Preserve normal exploration, riding and conversations. Verify keyboard, mouse and landscape touch, cancellation and restoration.

## Evidence and handoff

2026-12-21 • 899aa57 integrated as f3ccaa3. Camera study and M01 shoulder access verified on WebGPU desktop and WebGL 2 emulated landscape. Combined build identical, 24 focused passes. Three parallel timing checks passed in isolation. [Evidence](../evidence/SL_21/README.md).
