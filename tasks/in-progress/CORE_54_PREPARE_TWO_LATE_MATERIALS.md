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

- [ ] The two materials are named.
- [ ] No frame over 50 ms in the first 10 s of standing, on both renderers, five starts each.
- [ ] The start is not slower, and the pictures are the same.
- [ ] Run npm test.

## Evidence and handoff

Pending.
