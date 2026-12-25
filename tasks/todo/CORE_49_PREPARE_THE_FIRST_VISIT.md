# CORE_49 — Prepare the shaders of a first visit

Milestone: A3
Depends on: CORE_42
Priority: optional
Owner: unassigned
Writes: src/renderer.ts, src/lighting.ts, src/gradualDraws.ts, src/cities/arequipa/start.ts, tests/core_49.test.mjs, tests/core_42.test.mjs, tasks/evidence/CORE_49
Blocked by: none

## Outcome

On a first visit the graphics driver knows none of the shaders of the game. CORE_42 measured it on a laptop: on WebGPU the picture stands still for about 9.4 s right after the player "can walk", because the first frames ask for 410 pipelines at once, 271 of them for shadows. Later visits are quick, so nobody who works on the game sees it. Prepare the pipelines while the city loads, or need fewer of them, so that the game is playable when it says so.

`tasks/evidence/CORE_42/record.mjs DIST RUNS OUT fresh` imitates a first visit.

## Acceptance

- [ ] A list of the pipelines asked for in the first frames, by what they draw, with those that could be shared.
- [ ] On an imitated first visit, no frame over 200 ms in the first two seconds of walking, on WebGPU and WebGL 2, or a written reason why not.
- [ ] The time until the picture first moves for good on a first visit, before and after, five starts each. It must not be longer than before.
- [ ] Later visits do not start slower, ten starts each.
- [ ] The same pictures on both renderers, with shadows, by day and by night.
- [ ] Run npm test.

## Evidence and handoff

Pending.
