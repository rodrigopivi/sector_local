# ENG_08 — The ground of La Marina, cut in a worker

25 December 2026. **Adopted.** The avenue is cut by the worker of [ENG_02](../ENG_02/README.md), before the streets around Bolívar, while the rest of the city loads.

## What changed

- `src/chili/avenue.ts` holds the cutting, now free of Three.js. `marina()` in `src/chili/build.ts` makes the shape from its numbers, or cuts it itself when it gets none.
- One worker does both grounds and then ends. Without a worker, or if it breaks, the page cuts them as before.
- The shape is the same byte for byte as on main: 109,562 points, 43,552 triangles, the same material and place in the scene. Where people can walk comes from `src/chili/layout.ts`, not from this shape, and did not change.

## Three ways to get it

| | Work of the page | Download for each new visitor |
|---|---:|---:|
| Page cuts it | about 400 ms | nothing |
| Worker cuts it (adopted) | copying the numbers and the normals | 5 kB more in the worker's file, before compression |
| File made beforehand, floats | the same copying | 375 kB compressed (Brotli) |
| File made beforehand, packed in 16 bits | copying and unpacking | 279 kB compressed (Brotli) |

The time to cut comes from Node on the same laptop ([prebuilt.mjs](prebuilt.mjs)). The file is not worth its size: the worker is ready before the streets ask, so a file could only win if it arrived sooner. It would also have to be made again with every change of the plan. It was weighed, not built into the game.

## Starts of the game

Laptop (Apple M4 Max, on its charger), Chrome 159 headless, 1440 × 900 at twice the pixels, quality High. Main at `9b683c3` and this branch, five starts each, in turns. Medians in milliseconds, made with [start.mjs](start.mjs).

| | Main | Worker | Difference |
|---|---:|---:|---:|
| WebGPU, first control | 5,484 | 5,246 | −238 |
| WebGL 2, first control | 6,150 | 5,913 | −237 |
| Streets stage, WebGPU | 2,264 | 2,021 | −243 |
| Longest single task, WebGPU | 1,962 | 1,970 | +8 |
| Longest single task, WebGL 2 | 2,619 | 2,602 | −17 |

- The worker was faster in all ten pairs.
- The first start on WebGL 2 took 13,088 ms, on main. The driver had to translate its shaders then. The medians hide it.
- Files: [WebGPU](start-webgpu.json), [WebGL 2](start-webgl.json).

## Approach, retreat, re-entry and rapid travel

This ground is made once, before the player can walk, and is never made again. Coming near, leaving, coming back or travelling fast asks for no job, so there is nothing to cancel and nothing can arrive late. The sectors may drop its buffers on the graphics chip and send the same arrays again, as before. For the same reason nothing had to be agreed with GEN_22. The queue itself is stressed with 300 fast changes in `tests/eng_02.test.mjs`.

With the worker's file refused the game starts on both renderers, says so in the console, and every large shape has the same bytes as with the worker. After a normal start no ground worker is left ([result](fallback.json), made with [fallback.mjs](../ENG_02/fallback.mjs)).

`tests/eng_08.test.mjs`: the same shape from the numbers of a worker and of the page, every point on the ground people walk on, no worker, one worker for both jobs and the avenue first.

ENG_03 was not used, because no WASM was compared.

## Tests

Together with CORE_49 at `c786f1a`: unit tests 1347 pass, 7 skipped, none fails. Browser tests 52 of 52.

## Not measured

Phones. A phone with few processor cores may gain less.
