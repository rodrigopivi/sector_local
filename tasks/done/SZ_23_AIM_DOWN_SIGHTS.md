# SZ_23 — Aim down the rifle sight

Milestone: A3
Depends on: SZ_22
Priority: required
Owner: codex
Writes: src/aimCamera.ts, src/airRifle.ts, src/walk.ts, src/style.css, src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/opening.css, tests/sz_23.test.mjs, tasks/evidence/SZ_23, README.md
Blocked by: none

## Outcome

Separate the V camera cycle from a deliberate eye-level sight on the M01 air rifle.

## Acceptance

- [x] Provide dedicated desktop and landscape touch controls from OTS. Keep the sight centred without unlocking free FPS.
- [x] Preserve the target on the paving and fire checks, support either shoulder, reset on exit and respect reduced motion.
- [x] Verify desktop and touch shooting, camera transitions and restoration.

## Evidence and handoff

2026-12-22 • d518899 integrated as 06ab2a4. [Evidence](../evidence/SZ_23/README.md). V selects OTS, G or Apuntar toggles the sight, right mouse holds it. Desktop and emulated touch shots verified, both shoulders and cancellation. Combined build identical, 37 focused checks and type check passed. Full suite 825 passed, two skipped, two bicycle failures (frame timing and stopped stalled Chrome). All three rides passed in isolation.
