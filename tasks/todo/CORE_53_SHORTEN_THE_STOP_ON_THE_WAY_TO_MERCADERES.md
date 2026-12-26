# CORE_53 — Shorten the stop on the way to Mercaderes

Milestone: A3
Depends on: QA_35
Priority: optional
Owner: unassigned
Writes: src/sectors.ts, src/gradualDraws.ts, src/lighting.ts, src/renderer.ts, src/cities/arequipa/start.ts, tests/core_53.test.mjs, tasks/evidence/CORE_53
Blocked by: none

## Outcome

[QA_35](../evidence/QA_35/README.md): the first walk into Calle Mercaderes stops for about 0.6 s, on WebGL 2 on every visit. Find what the frame waits for, and prepare it earlier in small pieces.

## Acceptance

- [ ] The cause, from a profile of that frame on both renderers.
- [ ] The longest frame on the way there before and after, first visit and return, five rounds each.
- [ ] The start is not slower, and the pictures are the same.
- [ ] Run npm test.

## Evidence and handoff

Pending.
