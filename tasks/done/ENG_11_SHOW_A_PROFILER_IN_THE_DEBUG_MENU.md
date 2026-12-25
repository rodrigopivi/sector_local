# ENG_11 — Show a profiler in the debug menu

Milestone: A3
Depends on: ENG_01
Priority: optional
Owner: iris
Writes: src/debug, tests/eng_11.test.mjs, tasks/evidence/ENG_11
Blocked by: none

## Outcome

Add a development-only profiler view for frame percentiles, worker queue, material preparation, sector residency, collision counts and resource growth.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Verify diagnostics stay out of ordinary play and measure profiling overhead.
- [x] Run npm test.

## Evidence and handoff

24 December 2026, tested on `a7fa6b6`. [What was made and checks](../evidence/ENG_11/README.md).
