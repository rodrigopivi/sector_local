# CORE_12 — First steps from spawn

Milestone: A3
Depends on: CORE_11
Priority: required
Owner: codex
Writes: src/sanFrancisco/traffic.ts, src/portales.ts, src/main.ts, src/renderer.ts, src/plaza.ts, src/lighting.ts, tests/scenery.test.mjs, tasks/evidence/CORE_12
Blocked by: none

## Outcome

Identify and reduce the remaining first-walk WebGL stall before the San Francisco crossing.

## Acceptance

- [x] Compare first steps and crossing with the same camera and input.
- [x] Check both renderers and retain the district preparation and scene quality.

## Evidence and handoff

2026-12-18 • ecc38e7 • npm test 441/441, focused scenery and traffic 15/15. Headless first walk through the district boundary reached 16.8 ms maximum on both renderers. WebGL links during movement fell from three to zero. [Trace and reproduction](../evidence/CORE_12/README.md). Physical phone validation remains open.
