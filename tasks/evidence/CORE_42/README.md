# CORE_42: the pause at the first step

**Result.** The pause caused by the arriving residents is gone on both renderers: no frame over 100 ms in ten starts each,
and first control does not come later. **On a first visit the card's goal is not met.** When the graphics driver
has never seen the shaders of the game, WebGPU stands still for about 9.4 s right after the player "can walk", before and after
this change. WebGL 2 improves from 772–1034 ms to 270–324 ms.

"Main" is commit 9b683c3 with ENG_06. "New" is this branch. Apple M4 Max on the charger, Chrome 159 headless, nobody playing, 25 December 2026.

## Causes

1. Two large pictures (faces 3072 x 3072, clothes 2048 x 2048) went to the chip in one frame and were decoded there on the main thread (ENG_01).
2. Only one body was prepared. Residents use two colour formats, and packs, scarves, pushchairs and the visitor have
   materials of their own. Each was built in the middle of a frame. On WebGL 2 a scarf cost 148 ms and a pushchair 164 ms in one start.
3. The rest of the city. The first drawn frames ask WebGPU for 410 pipelines at once, 271 of them for shadows.
   The page goes on and reports control, but the graphics process still works through them, and no
   frame comes out. If the driver has them in its store this is short. If not, it lasts seconds. This change does not touch it.

## Change

- `src/residents/atlas.ts`, used by `src/pedestrians.ts`: `createImageBitmap` decodes the pictures beside the game. Colours and transparency are
  not converted. Each picture goes to the chip in its own frame and its copy in ordinary memory is freed.
- `src/gradualDraws.ts`: phones already build new materials a few per frame and draw when ready. People who arrive use the same path
  on every device. A person is drawn only when body, clothes and all they carry are ready.
- `src/cities/arequipa/start.ts`: uses both. `residents=ready` waits until nobody is held back.

No switch, new asset, tool or licence. KTX2 was not tried, because the simpler option was enough for the pictures.

## Longest frame in the first two seconds of walking

`step.mjs`, ten starts each, main and new in turns of five.

| | Main median | Main worst | Over 200 ms | New median | New worst | Over 200 ms |
| --- | --- | --- | --- | --- | --- | --- |
| WebGPU | 164.5 ms | 1303 ms | 1 of 10 | 74.5 ms | 83 ms | 0 of 10 |
| WebGL 2 | 266.5 ms | 349 ms | 10 of 10 | 86 ms | 89 ms | 0 of 10 |

The 1303 ms on main fell in the first WebGPU start after a series on WebGL 2. New always ran right after main in this series,
so the driver probably had its shaders ready. This table does not show that such a frame is gone.

## First visit

`record.mjs ... fresh` adds an invisible amount to every shader, different in each start, so the driver knows none. Three starts each.

| | Main longest | New longest |
| --- | --- | --- |
| WebGPU | 10339, 9313, 9332 ms | 9363, 9374, 9429 ms |
| WebGL 2 | 1034, 772, 785 ms | 324, 270, 320 ms |

On WebGPU the player moves 0.00 to 0.05 m in 700 ms, on both builds. On WebGL 2 two frames over 200 ms remain in new: 205 to 227 ms for the player's face
(material `Rostro`) in the first frame of the walk, and 270 to 324 ms about one second later, when the page works only 9 to 10 ms and the driver links programs.

## The long WebGPU frame, recorded

- 967 ms (new, on battery, 24 December) and 1303 ms (main): the graphics process was inside one WebGPU command flush for 950 and 1285 ms, while
  the page was mostly idle.
- `recorded-main.json`: main, in the scene of the test "player moves". The player walked 0.31 m of the usual 0.7 to 1.0 m, and a frame of 1364 ms followed.
- The same scene with `fresh`: the player stands still in 3 of 3 starts on main and 3 of 3 on new (limit 0.2 m).

Proven: an unknown set of shaders is enough to make "player moves" fail, on both builds. Without `fresh` it did not fail in 18 starts on main and 18 on new,
so the failures seen on 24 December were not caught themselves. They are not fixed by this card.

## First control

`start.mjs`, ten starts each, two groups of five. Medians of each group.

| | Main control | New control | Main residents ready | New residents ready |
| --- | --- | --- | --- | --- |
| WebGPU | 5459, 5428 ms | 5461, 5428 ms | 6499, 6458 ms | 6475, 6453 ms |
| WebGL 2 | 6104, 6093 ms | 6106, 6102 ms | 7496, 7455 ms | 7444, 7436 ms |

The slowest WebGL 2 start was 6427 ms in new and 6170 ms in main. New ran first in each pair, and both of its slow starts were the first of their group.

## Pictures

`same.mjs` compares four seated residents, near and far, by day and by night. Old left, new right: `webgpu-day.jpg`, `webgl-night.jpg`. In the middle of the 16 near pictures
(face and body) no colour value differs by more than 1, except in one picture, where 0.02 % of the points differ by up to 9.
Whole pictures differ as much as main differs from itself, because trees and flags move.

## Tests

- `tests/gen_34.test.mjs`: 5 of 6 full runs pass, with the limits unchanged. The third run failed in its first visit, plain `?play` on WebGPU
  (walked less than 0.3 m or not at all). It was the first WebGPU start after `fresh` recordings. That fits cause 3, but the test records no frames, so it is
  not proven. Three more runs in a row, with nothing in between, passed.
- `core_31` and `debug`: 19 of 19. `gen_07`, `gen_50` to `gen_53`, `pedestrians`, `core_29`, `core_38`, `core_41`, `core_42`: 86 of 86.

## Review by Iris

The first full run failed four times in `tests/capture.test.mjs`. That tool freezes the clock, so the game draws one frame, nobody ever arrives and `residents=ready` never comes.
Now a complete redraw (`render(true)`) shows everybody at once, and `residents=ready` waits at most 120 frames of the browser for people to arrive.
After it, on commit `5234605`: unit tests 1330 pass, 7 skipped, none fails. Browser tests 51 of 52. The one failure is "player moves" in `tests/debug.test.mjs`, the fault of cause 3, which main has too.
`tests/gen_34.test.mjs` passed in both full runs. Five more starts of that commit, longest frame in ms: WebGPU 900, 68, 76, 81, 68; WebGL 2 196, 76, 75, 78, 73.
The long first start on WebGPU came right after the test run, with the driver's store changed. It is cause 3 again, now [CORE_49](../../done/CORE_49_PREPARE_THE_FIRST_VISIT.md).

## Not verified

- No real phone. The picture copies are freed, but memory on a phone was not measured.
- Residents while they arrive were not filmed. For a few frames a shadow may be on the ground before its person.
- `step.mjs` counts only frames that have ended, so it can miss a stall longer than its recording. `record.mjs` waits for the end.

## Next

The first visit needs a card of its own: fewer shadow pipelines, or preparing the city's pipelines beside the loading, before control is reported.
Until then the timed walking tests can fail whenever the driver's store has been emptied.
