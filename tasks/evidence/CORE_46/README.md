# CORE_46 — Far shadows are drawn less often on computers too

25 December 2026. **Adopted: 0.2 to 0.9 ms less work per frame while moving, and the picture is the same to the eye. No gain of the graphics chip could be shown.**

## Change

The sun has three shadow layers: up to about 31 m, 69 m and 185 m from the camera. While the camera moves the nearest is still drawn in every frame. The middle one is now kept for 2 frames and the far one for 4, or less if the view leaves the box it was drawn for. Phones do the same since CORE_27, but for 8 and 30 frames. On a computer cars and people can be seen farther out, so their shadows must not lag that much: at 60 frames a second the far layer is 0.07 s old at most.

- `src/shadowHold.ts` takes the ages from outside: `life` for computers, `phoneLife` as before.
- `src/lighting.ts` has one way for all devices. The special way of computers is gone.
- While the view stands still nothing is computed for shadows. A first version did, and took 0.1 ms.

## Pictures

[pictures.mjs](pictures.mjs) walks, turns and rides with the real controls. At 12 moments a scene it draws all layers anew for the same moment and compares.

| | Layers per frame before | Now | Pixels off by more than 24 of 255, worst, WebGPU | WebGL 2 |
|---|---:|---:|---:|---:|
| Walking, plaza | 3 | 1.7 | 0.002 % | 0.002 % |
| Turning, plaza | 3 | 1.7 | 0.001 % | 0.001 % |
| Walking, Jerusalén | 3 | 1.7 | 0.000 % | 0.000 % |
| Riding, plaza | 3 | 1.7 | 0.014 % | 0.014 % |

Example: [riding](riding.jpg).

## Time

`tools/engine/profile/frames.mjs`, High, 1440 × 900 at twice the pixels, in turns, 6 s a scene. Laptop, Apple M4 Max, Chrome 159 headless. Medians of each round in ms, before → now.

| Work on the main thread | WebGPU, three rounds | WebGL 2, two rounds |
|---|---|---|
| Walking, plaza | 7.7, 7.7, 7.6 → 7.0, 7.0, 7.1 | 7.7, 7.7 → 7.3, 7.1 |
| Walking, Jerusalén | 6.2, 6.3, 6.1 → 6.0, 5.9, 6.0 | 6.7, 6.5 → 5.8, 6.1 |
| Riding, plaza | 7.5, 7.5, 7.4 → 6.8, 6.8, 6.8 | 7.6, 7.6 → 6.9, 6.8 |

Both builds are older than CORE_45, so people still cost 3 ms in both.

Together with CORE_45, one round on the final code (`92a3021`), WebGPU:

| | Median before | Now | p99 before | Now |
|---|---:|---:|---:|---:|
| Standing, plaza | 5.7 | 3.9 | 7.8 | 5.0 |
| Walking, plaza | 7.7 | 5.5 | 11.6 | 9.5 |
| Standing, Jerusalén | 5.4 | 3.5 | 6.7 | 4.3 |
| Walking, Jerusalén | 6.3 | 4.1 | 7.5 | 5.1 |
| Riding, plaza | 7.4 | 5.1 | 12.4 | 9.9 |

**Graphics chip, WebGPU:** the rounds do not agree. Walking in the plaza took 9.2, 7.6, 6.4 ms before and 8.4, 8.1, 8.0 now; riding 9.4, 8.3, 8.9 and 8.7, 8.8, 8.0. The chip changes its own speed, and the difference is smaller than that. ENG_01 had hoped for up to 4 ms.

All rounds: [frames.json](frames.json).

## Tests

`npm test` at `f17e913`: 1432 pass, 7 skipped, 0 failed (1374 of the unit files, 58 of the browser files). An earlier run failed twice in `tests/eng_10.test.mjs`: one of the game's own residents had walked up to the player and was counted as something left behind. `tasks/evidence/ENG_10/mounts.mjs` now leaves the game's own residents out; three repeats passed 7 of 7.

`tests/plaza.test.mjs` now waits until the game draws. Since CORE_49 nothing is drawn before all is prepared, and under load its first two views gave the same picture.

## Not measured

Phones, where nothing changes. Real screens with 120 Hz, where the kept layers are half as old.
