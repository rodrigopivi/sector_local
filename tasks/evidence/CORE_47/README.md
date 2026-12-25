# CORE_47 — The canvas is no longer smoothed

25 December 2026. **Adopted: the same pictures with 166 MB less graphics memory on computers.**

The city is drawn into a texture, smoothed there, and copied to the canvas. The canvas had its own four samples per pixel, which changed nothing. `createRenderer` in `src/renderer.ts` now leaves them out. Phones already did (CORE_27).

Two studio pages, `tools/residents/studio.ts` and `lineup.ts`, draw straight to the canvas. They ask for smoothing, so they look as before.

## Pictures

[same.mjs](same.mjs) draws three places in both builds with the clock standing still: dawn, afternoon, night, and afternoon and night in the rain. Quality High, Medium and Low, WebGPU and WebGL 2.

**90 of 90 pictures are identical.** The first run of this check also said so, but its rain never came: only 9 of 15 pictures of a series differed from each other. Now all 15 do. The wet ground and the dark sky are there ([picture](rain.jpg)); falling drops are hard to see in it.

`tests/core_47.test.mjs` compares a small scene on both renderers: the same with and without a smoothed canvas, and hard edges if a page draws straight to the canvas without asking.

## Memory

`tools/engine/profile/memory.mjs`, WebGPU, High, 1440 × 900 at twice the pixels, three rounds each, medians in MB. Laptop, Apple M4 Max, Chrome 159 headless.

| | Before, start | After, start | Before, after six streets | After, after six streets |
|---|---:|---:|---:|---:|
| Smoothing textures | 415 | **249** | 415 | **249** |
| Largest total of textures and buffers | 959 | 835 | 1,057 | 936 |
| Graphics process, as macOS counts it | 2,686 | 2,514 | 3,227 | 3,076 |

The graphics process varies by up to 360 MB between rounds, so its difference is only a rough sign. All rounds: [memory-webgpu.json](memory-webgpu.json).

## Tests

At `3c93db2`: unit tests 1349 pass, 7 skipped, one failed. Browser tests 54 of 54. The failure is `capture`: its Chrome locked up inside macOS before it opened a page and was stopped after 15 minutes. Repeated alone, `capture` passes 7 of 7. QA_33 is about that.

## Not measured

Memory on WebGL 2, frame times, and phones, where nothing changes.
