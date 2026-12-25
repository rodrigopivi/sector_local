# ENG_11 — A profile in the debug menu

25 December 2026. **Perfil** in the debug menu (backtick key, development server only) shows frame percentiles, long frames, prepared materials, growth of resources, streets in memory, obstacles nearby and any worker queue that joins with `watch`. How to read it is in [src/debug/README.md](../../../src/debug/README.md).

![The profile over the plaza](webgpu.jpg)

## Cost

Laptop (Apple M4 Max, on its charger), Chrome headless, development server, quality High. Eight stretches of eight seconds with the profile off and on in turns, made with [view.mjs](view.mjs).

| Median work per frame, ms | Off | On |
|---|---|---|
| WebGPU | 10.0, 8.1, 8.4, 8.3 | 8.2, 7.8, 8.3, 7.8 |
| WebGL 2 | 11.6, 8.2, 8.4, 8.8 | 8.8, 8.2, 8.6, 8.3 |

No cost shows. The view measures itself: 0.007 ms per frame. The first stretch is slower on both because the game had just started, and it was always one without the profile, so do not read the rows as a gain. Files: [WebGPU](webgpu.json), [WebGL 2](webgl.json).

## Not in ordinary play

The production build holds none of its words or names. While it is off it records nothing.

## Limits

- The frame times are from the browser's clock. They say nothing about the graphics chip.
- The number of prepared materials comes from an internal map of Three r180. If a later version renames it, the view shows 0.
- The game does not hand a worker queue to `watch` yet. The one queue there is (ENG_02) closes before play begins.
- No phone was measured.
