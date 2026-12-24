# CORE_39 • Every street gives its graphics memory back

23 December 2026

**The long lap now peaks at 257 MB of shapes on the graphics card. This afternoon it was 595 MB. It is part of the ordinary game; `?sectors=off` keeps everything, to compare.**

## Change

- GEO_09 released the five oldest streets, and only on request. Now all 251 pieces take part, on both renderers, within a budget of 80 MB. `?sectors=60` sets another budget.
- Pieces that the rules of `src/blocks.ts` hide go first, because turning round cannot bring them back. Then the farthest.
- What is within 45 m, was drawn in the last 8 seconds or lies ahead of the player stays. So the total can pass the budget.
- The shared house parts of CORE_40 (7 MB) and the Cathedral are not released.

## Memory

The long lap of ENV_87, phone settings, headless Chrome on a MacBook, one run each. Vertex and index buffers on the graphics card:

| | Start | Peak | End |
|---|---:|---:|---:|
| ENV_88, before CORE_38 | | 595 MB | |
| CORE_38, nothing released | 206 MB | 417 MB | 413 MB |
| CORE_39, 140 MB budget | 206 MB | 335 MB | 294 MB |
| CORE_39, 80 MB budget | 206 MB | 336 MB | 233 MB |
| **With CORE_40, WebGPU** | 189 MB | **257 MB** | 242 MB |
| **With CORE_40, WebGL 2** | 183 MB | **248 MB** | 233 MB |

The larger budget did not lower the longest frames, so 80 MB stays. Pictures, shadows and the arrays in the page are not in these figures.

## Speed

Frames are limited to 30 per second. Milliseconds on the same lap at 22 m/s:

| | Median | 99 % | Longest |
|---|---:|---:|---:|
| Nothing released, WebGPU | 33.3 | 39.9 | 46 |
| 80 MB, WebGPU | 33.3 | 39.3 | 45 |
| With CORE_40, WebGPU | 33.3 | 40.9 | 50 |
| With CORE_40, WebGL 2 | 33.3 | 40.5 | 336, once |

WebGL 2 was not measured with nothing released on this lap, so the cause of its one long frame is not known. CORE_38 saw single frames of 96 and 248 ms on WebGL 2 before and 46 and 128 ms after its change.

`turn.mjs` stands in five places until pieces go, then turns half round in half a second and back. The longest frame is 41 ms or less in all of them, against 36 (WebGPU) and 41 ms (WebGL 2) with nothing released.

## Same picture

`same.mjs` compares 13 views before and after a release, by day on WebGPU and at night on WebGL 2. Views without moving things differ by 0.00 to 0.08 % of the pixels. The others differ by no more than about the same view twice (trees, water and flags move). When a release fails half way, or the module does not load, the city stays whole.

## Tests

With CORE_40: all unit test files 1,255 passed, 0 failed, 0 cancelled, 7 skipped (they need Blender or private files). All browser test files: 68 of 68 passed. `tests/core_39.test.mjs` is new. `tests/core_34.test.mjs` now expects every piece in the budget.

## Limits

No phone was used. `lap.mjs`, `turn.mjs` and `same.mjs` need the build of `tasks/evidence/CORE_25/phone.mjs`.
