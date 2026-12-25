# ENG_02 — One job in a worker

25 December 2026. **Adopted.** The ground of the streets around Bolívar is cut in a worker while the rest of the city loads.

## What there is

- `src/engine/jobs`: a queue in 170 lines. One job at a time for each worker, cancellation, replacement of a worker that does not stop or breaks, buffers handed over without a copy, and `stats`.
- `src/bolivar/ground.ts`: the cutting, now free of Three.js. `ground.worker.ts` runs it, `cutting.ts` asks for it.
- If no worker can start, or it breaks, the page cuts the ground as before.

The ground is the same byte for byte as before the split: 84,988 points of sidewalks and 108,228 of road. So are the grounds of the four other streets that use the same helper.

## Starts of the game

Laptop (Apple M4 Max, on its charger), Chrome 159 headless, 1440 × 900 at twice the pixels, quality High. One build, five starts each way, in turns. Medians in milliseconds, made with [start.mjs](start.mjs) and a trial switch that is gone now.

| | Page | Worker | Difference |
|---|---:|---:|---:|
| WebGPU, first control | 5,865 | 5,513 | −352 |
| WebGL 2, first control | 6,574 | 6,219 | −355 |
| Streets stage, WebGPU | 2,639 | 2,276 | −363 |
| Page work for this ground | 400 | 28 | −372 |
| Longest single task, WebGPU | 2,219 | 1,974 | −245 |
| Longest single task, WebGL 2 | 2,638 | 2,656 | +18 |

- The worker was faster in all ten pairs. The page never waited for it: the ground was ready before the streets asked.
- The first start on WebGL 2 took 12,985 ms, without the worker. The driver had to translate its shaders then. It counts, but the medians hide it, and the worker had no such start to compare.
- Files: [WebGPU](start-webgpu.json), [WebGL 2](start-webgl.json).
- The worker's file is 58 kB before compression. It holds a second copy of the street plans.

## Stress

`tests/eng_02.test.mjs`, 12 tests with real threads of Node: 300 fast changes of place, a job that never listens, a worker that throws or leaves, answers nobody waits for, the same message twice, closing in the middle. At the end no thread is alive.

[fallback.mjs](fallback.mjs) starts the built game with the worker's file refused. The game starts on both renderers, says so in the console, and every large shape in the scene has the same bytes as with the worker. After a normal start no ground worker is left ([result](fallback.json)).

## Not measured

Phones. A phone with few processor cores may gain less. Moving the camera or loading sectors does not use the queue yet, so the stress of changing sectors is only simulated.

## Next

`marina()` in `src/chili/build.ts` takes about as long and is the next candidate (ENG_08).
