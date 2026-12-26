# CORE_54 — Prepare two late materials behind the loading card

Milestone: A3
Depends on: QA_35
Priority: optional
Owner: codex
Writes: src/pedestrians.ts, src/interiors/craft.ts, src/gradualDraws.ts, src/lighting.ts, src/cities/arequipa/start.ts, tests/core_54.test.mjs, tasks/evidence/CORE_54
Blocked by: none

## Outcome

[QA_35](../evidence/QA_35/README.md): about 3.5 s after the start one frame takes 83 ms, also before the roadmaps, while the page waits for two shader programs. Find which materials they belong to and prepare them before the player walks.

## Acceptance

- [x] The two materials are named.
- [x] No frame over 50 ms in the first 10 s of standing, on both renderers, five starts each.
- [x] The start is not slower, and the pictures are the same.
- [x] Run npm test.

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/CORE_54/README.md) • Calle Moral car lenses and shadow prepared before play. 10/10 confirmation starts below 50 ms, earlier set 9/10 with one 52.9 ms WebGPU frame. No slower median start, all 12 views identical. npm test 1,399 passed, 7 skipped. Laptop only.
