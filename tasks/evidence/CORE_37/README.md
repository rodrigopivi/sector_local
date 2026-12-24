# CORE_37 • Rain starts near the player

23 December 2026

**The first drops now fall within 0.7 s of the button. Before, it took 13 s, and longer with every new street.** Rodrigo noticed the delay.

## Cause

The game placed 254,656 drops over the whole city before the first one fell, a few milliseconds per frame. With `?marinasur=off` the wait was 8.6 s.

## Change

A drop only shows within 30 m of the camera. `src/rainfall.ts` cuts the city into squares of 16 m and keeps only the squares within 44 m of the camera, at most 48, in one buffer of fixed size. Each square always gets the same drops. The rain waits only for the squares in sight; the rest follow a few milliseconds per frame. New streets add their piece to `showers()` in `src/rain.ts` as before, and no longer add to the wait.

The map of sheltered places, which only wet ground needs, is now made while it already rains.

## Time from the button

Headless Chrome on a MacBook, one run each (`rain.mjs`):

| | First drops | Wet ground |
|---|---:|---:|
| Before, square, phone settings, WebGPU | 13.4 s | 18.8 s |
| Now, square, phone settings, WebGPU | 0.04 s | 8.6 s |
| Before, square, high quality, WebGPU | 13.3 s | not measured |
| Now, square, high quality, WebGPU | 0.04 s | 9.3 s |
| Now, La Marina, phone settings, WebGL 2 | 0.6 s | 4.3 s |

The longest frame in the square was 85 ms before and after. On WebGL 2 it was 211 ms, with no run of the old version to compare.

## Same rain

- 254,134 drops for the whole city, against 254,656. In 2,494 squares of 8 m, none differs from the old rain by more than chance, and no drop falls to another height.
- Pictures of old and new in the square, on Zela, La Marina and Puente Grau look alike on both renderers. New ground is wet earlier.
- `tests/core_37.test.mjs`: everything in sight has rain before it starts, at seven places. It follows a bicycle down San Francisco and a jump to La Marina and back.
- In `tests/rain.test.mjs`, drops north of Z -484 may now use up to 0.2 m of the 0.45 m that is kept free beside walls. One drop at a street corner uses about 0.1 m. The old rain had the same rule, and its drops happened to miss that spot.

## Memory

The buffer holds 52,800 drops, 3.0 MB, against 14.3 MB before, both in ordinary memory and on the graphics card.

## Limits

No phone was used. All tests on the tested revision: 1,231 unit and 68 browser tests passed, 7 skipped, 0 failed.
