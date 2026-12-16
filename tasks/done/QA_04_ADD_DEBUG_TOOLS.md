# QA_04 — Add debug tools

Milestone: A3
Depends on: QA_01, CORE_04
Priority: required
Owner: iris
Writes: src/debug, src/main.ts, src/walk.ts, src/turn.ts, src/protagonist.ts, src/traversal.ts, tests/debug.test.mjs, tasks/evidence/QA_04
Blocked by: none

## Outcome

Add development-only backtick menu, Part jumps, god mode, fps, collider overlays and deterministic test hooks.

## Acceptance

- [x] Use each tool and reset state twice without duplicate listeners or events.
- [x] Production bundle and runtime expose neither menu nor test hooks.

## Evidence and handoff

16 December 2026 • Iris 8c26464 integrated and verified on 8af6e14. All 218 tests pass, including two tool cycles, WebGPU and WebGL 2, touch with reduced motion, portal floor changes, character facing and production isolation. SHA-256 matched all 28 production files against 9aed6c8. See tasks/evidence/QA_04/README.md for captures and headless timings. Debug saves are isolated. Part 5 awaits ENV_09 and god mode awaits health.
