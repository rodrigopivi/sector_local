# CORE_42: the pause at the first step

Status: the code is ready. The final timings and pictures are still missing (see "Not done yet").

## Cause

ENG_01 named the first part: the two large pictures of the residents (faces, 3072 x 3072, and clothes, 2048 x 2048)
went to the graphics chip in one frame, and were decoded there on the main thread.

A second part showed up here. The game prepared the materials of one resident before drawing, but residents
do not all store their colours in the same format, and packs, scarves, pushchairs and the plaza visitor have materials
of their own. Each of these was still built in the middle of a frame. In one start on WebGL 2 the game waited
148 ms for a scarf and 164 ms and 68 ms for a pushchair.

## Change

- `src/residents/atlas.ts`: the pictures are decoded beside the game with `createImageBitmap`, without changing
  colours or transparency. Each goes to the chip in a frame of its own, before anybody is drawn. The copy in ordinary memory is then freed.
- `src/gradualDraws.ts`: phones already build new materials a few per frame and draw an object when it is ready. People who
  arrive now use the same path on every device. A person is drawn only when body, clothes and everything
  they carry are ready.
- `src/cities/arequipa/start.ts`: uses both for the crowd and the plaza visitors. The old preparation of one body is gone.
  `residents=ready` is reported when nobody is held back any more.
- The line in `src/pedestrians.ts` that loads the pictures with the new helper is not in this branch yet. That file is reserved by
  ENG_06. Until then the pictures are still decoded on the main thread.

Compressed KTX2 pictures were not tried. No new file, tool or licence was added.

## Measurements so far

`tools/engine/profile/step.mjs`, four starts each, Apple M4 Max, in a copy that has the `src/pedestrians.ts` line too.
Longest frame in ms.

| Build | Renderer | Power | Median | Worst | Starts over 200 ms |
| --- | --- | --- | --- | --- | --- |
| Before (ENG_01, ten starts) | WebGPU | see ENG_01 | 168 | 171 | 0 of 10 |
| Before (ENG_01, ten starts) | WebGL 2 | see ENG_01 | 273 | 338 | 10 of 10 |
| Pictures and one body only | WebGPU | charger | 100 | 102 | 0 of 4 |
| Pictures and one body only | WebGL 2 | charger | 338 | 771 | 4 of 4 |
| This version | WebGPU | **battery, does not count** | 66 | 967 | 1 of 4 |
| This version | WebGL 2 | **battery, does not count** | 80 | 191 | 0 of 4 |

The start with 967 ms had a second frame of 592 ms. The main thread worked only 29 ms and 11 ms in the draw of those two frames,
and the cause is not known. ENG_01 saw the same kind of thing before this change: 817 and 1653 ms in the first two starts without the profiler. It must be looked for again on the charger. The 191 ms on WebGL 2 is
the first frame of the walk: the driver prepares the player's face (161 ms).

## Checks

- `tests/core_42.test.mjs`: 4 tests. `tests/core_29`, `core_38` and `core_41` also pass.
- Type check passes with and without the `src/pedestrians.ts` line.

## Not done yet

- Ten starts of `step.mjs` and `start.mjs` on both renderers, on the charger, before and after.
- Three runs of `tests/gen_34.test.mjs`, and the other browser tests of residents.
- Pictures of residents near and far, day and night, on both renderers. `same.mjs` in this folder makes and compares them; it has not completed a run.
- Memory on a phone.
