# QA_01 — Capture baselines

Milestone: A1
Depends on: CORE_02
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Build a headless browser harness with deterministic clock, seed, camera poses and readiness signals.

## Acceptance

- [x] Two runs capture matching frames, console logs and frame timing with named presets.
- [x] An intentional test error fails the run. Document how to reproduce and remove the injected error.

## Evidence and handoff

2026-12-14 • [Harness](../../tools/capture.mjs) · [Reproduction](../../README.md#reproducible-visual-review) · [Desktop](../evidence/QA_01/desktop/) · [Compact](../evidence/QA_01/compact/)

QA_INJECT=1 with a temporary output directory triggered the expected assertion on QA sentinel. Clean npm run qa generated 26 matching SHA-256 frame pairs at two resolutions. Each run JSON contains console output, timestamps and per-pose timing. Images are the pre-review baseline.
