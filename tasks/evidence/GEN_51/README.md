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

`views.jpg` shows walking, greeting and sitting on WebGPU, high tier. The owner's critique is pending.

## Tests

- `tests/gen_51.test.mjs`: 8 pass.
- Other non-browser files: 782 tests, 773 pass, 3 skipped, 6 fail. Four were capture tests that need a production build; they pass with one. **Two still fail**, see below.
- Browser files: 57 tests, 55 pass. The two failures were debug tests that count the player's obstacles, and led to the 5 m limit. That file passes since; the other browser files were not run again.
- Type check and build pass.

## Open: two older guards

`tests/gen_42.test.mjs` and `tests/gen_44.test.mjs` each assert that nothing in the game loads this motion. QA_31 adopted it, so both must change, but neither file is in this card's `Writes`. `guards.patch` proposes the change: only the visitor and the seat record may use it. The two changed tests pass on a scratch copy.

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
