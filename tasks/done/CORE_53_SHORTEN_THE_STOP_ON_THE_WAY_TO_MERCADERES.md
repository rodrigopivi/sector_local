# CORE_53 — Shorten the stop on the way to Mercaderes

Milestone: A3
Depends on: QA_35
Priority: optional
Owner: codex
Writes: src/sectors.ts, src/gradualDraws.ts, src/lighting.ts, src/renderer.ts, src/cities/arequipa/start.ts, tests/core_53.test.mjs, tasks/evidence/CORE_53
Blocked by: none

## Outcome

[QA_35](../evidence/QA_35/README.md): the first walk into Calle Mercaderes stops for about 0.6 s, on WebGL 2 on every visit. Find what the frame waits for, and prepare it earlier in small pieces.

## Acceptance

- [x] The cause, from a profile of that frame on both renderers.
- [x] The longest frame on the way there before and after, first visit and return, five rounds each.
- [x] The start is not slower, and the pictures are the same.
- [x] Run npm test.

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/CORE_53/README.md) • ee586f00 • Median longest simulated first walk frame fell from 611 to 85 ms on WebGPU and 621 to 65 ms on WebGL 2. All 12 pictures match. npm test passed 1,396, skipped 7. Laptop only.
