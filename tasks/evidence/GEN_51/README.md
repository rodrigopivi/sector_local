# GEN_51 evidence — one resident with the adopted motion

2026-12-22, on `a8c7ec4`. Apple laptop, headless Chrome with Metal. No phone and no headed run were measured.

## What was built

- `src/residents/places.ts`: one seat record for the crowd and everyone else. It also refuses a place within 0.6 m of a sitter.
- `src/residents/navigation.ts`: route search on a 0.4 m grid from the city's own collision and ground, spread over frames.
- `src/residents/visitor.ts`: behaviour. Stroll, pause, greet, sit, rise, leave.
- `src/cities/arequipa/visitor.ts`: casting, loading, entry out of sight, player collision within 5 m, evacuation and teardown.
- `src/pedestrians.ts`: the crowd reserves its seats in the record and walks round guests.
- `src/cities/arequipa/start.ts`: invites the resident four seconds into a walk, in ordinary play only.

## Results against the acceptance points

1. **Seats and unchanged crowd.** `crowd.mjs` compares this crowd with the one at `a8c7ec4`: 73 people, three seeds, with a player near and far, four minutes each, evacuation and return included. 0 of 8,640 compared frames differ (`crowd.json`). Seat ownership is checked on every frame of the test runs.
2. **Routes.** The test searches half of all ordered pairs of the 15 entries and stops, and samples each route every 0.1 m for room and level ground. A person in the way is passed; a blocked goal or a closed ring is given up. `lives.jsonl` holds four six-minute lives with the full crowd: never off the ground, no step in height, longest wait 3.1 s.
3. **Nobody walks through anybody.** In those lives no crowd member who was not seated or resting came closer than 0.50 m. In the game the real player walked straight at the resident and stopped at 0.52 m, then backed away (`bump.jsonl`, both renderers). In the `walks` life the scripted player ignores collision, so its `playerMin` of 0.12 m is not a finding.
4. **Loading and leaving.** With the library or the pack missing, nobody appears, no seat is held and nothing stays in the scene. Evacuation, return and teardown free the seat and the collision block, and leave the crowd's materials alone. The rights record does not ship.
5. **Frame times** (`measure-*.json`, production build with review hooks, one load each, fixed camera, 7 s per phase):

| Renderer, tier | p95 frame before / with / after | p95 script before / with / after | worst script with |
|---|---|---|---|
| WebGPU low | 16.8 / 16.7 / 16.8 ms | 8.9 / 8.6 / 8.5 ms | 12.4 ms |
| WebGL 2 low | 16.7 / 16.8 / 16.7 ms | 9.2 / 9.4 / 9.2 ms | 12.5 ms |
| WebGPU high | 16.8 / 16.7 / 16.7 ms | 8.4 / 8.6 / 8.5 ms | 12.4 ms |
| WebGL 2 high | 16.8 / 16.8 / 16.7 ms | 9.3 / 9.6 / 9.6 ms | 12.5 ms |

No frame was missed, also while loading. Frames are capped at 60 Hz, so GPU time below that cap is not visible here. The resident was walking in all four runs; sitting and greeting were not timed. These runs came before the collision block was limited to 5 m.

`views.jpg` shows walking, greeting and sitting on WebGPU, high tier. The owner approved these views on 2026-12-22.

## Tests

On this branch combined with main at `6fe1453` (which adds GEN_13), with a production build present:

- Non-browser files: 787 tests, 785 pass, 2 skipped, 0 fail. This includes the 8 in `tests/gen_51.test.mjs`.
- Browser files, one at a time: 57 tests, 57 pass.
- Type check and build pass.

An earlier run failed two debug tests that count the player's obstacles. That led to the 5 m limit.

## Two older guards

`tests/gen_42.test.mjs` and `tests/gen_44.test.mjs` each asserted that nothing in the game loads this motion. QA_31 adopted it, and the owner approved changing both. Only the visitor and the seat record may use it now.

## Limits

- The resident's choices use a fixed seed, so each visit begins with the same plans until the player or the crowd interferes.
- When a greeting ends they stand a moment and choose a new goal. They greet again after 75 s at the earliest, and not on the way to a bench.
- During an evacuation they walk on until nobody is looking, however long that takes.

## Commands

    node --test tests/gen_51.test.mjs
    node tasks/evidence/GEN_51/run.mjs 6 11 far
    node tasks/evidence/GEN_51/crowd.mjs BASE_SRC 4
    node tasks/evidence/GEN_51/bump.mjs gpu
    node tasks/evidence/GEN_51/views.mjs OUT gpu high
    node tasks/evidence/GEN_51/measure.mjs build DIST
    node tasks/evidence/GEN_51/measure.mjs run DIST OUT gpu low
