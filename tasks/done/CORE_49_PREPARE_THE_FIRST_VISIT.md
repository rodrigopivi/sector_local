# CORE_49 — Prepare the shaders of a first visit

Milestone: A3
Depends on: CORE_42
Priority: optional
Owner: iris
Writes: src/renderer.ts, src/lighting.ts, src/gradualDraws.ts, src/cities/arequipa/start.ts, tests/core_49.test.mjs, tests/core_42.test.mjs, tasks/evidence/CORE_49
Blocked by: none

## Outcome

On a first visit the graphics driver knows none of the shaders of the game. CORE_42 measured it on a laptop: on WebGPU the picture stands still for about 9.4 s right after the player "can walk", because the first frames ask for 410 pipelines at once, 271 of them for shadows. Later visits are quick, so nobody who works on the game sees it. Prepare the pipelines while the city loads, or need fewer of them, so that the game is playable when it says so.

`tasks/evidence/CORE_42/record.mjs DIST RUNS OUT fresh` imitates a first visit.

## Acceptance

- [x] A list of the pipelines asked for in the first frames, by what they draw, with those that could be shared.
- [x] On an imitated first visit, no frame over 200 ms in the first two seconds of walking, on WebGPU and WebGL 2, or a written reason why not.
- [x] The time until the picture first moves for good on a first visit, before and after, five starts each. It must not be longer than before.
- [x] Later visits do not start slower, ten starts each.
- [x] The same pictures on both renderers, with shadows, by day and by night.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `c786f1a`. [Evidence](../evidence/CORE_49/README.md). On an imitated first visit the 9.4 s standstill is gone (longest walking frame 39 ms on WebGPU, 52 ms on WebGL 2) and the picture moves for good after 11.3 s instead of 14.6 s. The loading card itself stays 6.1 s longer on WebGPU. Later visits are not slower. Also repairs a fault of CORE_42 (`usedTimes`). 198 of 198 pictures identical. Unit tests 1347 pass, 7 skipped; browser tests 52 of 52. Phones were not measured.
