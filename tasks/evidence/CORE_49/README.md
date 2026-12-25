# CORE_49 — A first visit without a standstill

25 December 2026. On a first visit the graphics driver knows none of the shaders of the game. [CORE_42](../CORE_42/README.md) found that WebGPU then stood still for more than 9 s right after the player "can walk". Now the loading card stays until the first picture really moves, and the wait itself is shorter.

## Cause

The first frame that is drawn asks for every material of the city, its shadows and its effects. In a drawn frame Three asks for them one by one, and the driver finishes each before the next. WebGPU also has a way to ask without waiting, and then the driver works on several at a time.

| Asked for before the walk, WebGPU | At once, one by one | Beside each other |
|---|---:|---:|
| Before | 409 | 9 |
| Now | 22 | 397 |

The 22 that are left belong to Three itself: smaller copies of textures, the light of the sky and the effects over the finished picture. Of the 410 at the start, 271 draw shadows. What makes them differ was not studied, because sharing them was not needed any more.

## Change

- `src/gradualDraws.ts`: `prepare(frame)` goes through a whole frame and asks for the materials of the city beside each other, without drawing it. Pictures of other scenes are always drawn, because Three makes some of them only once, such as the light of the sky.
- `src/lighting.ts`: does that at most four times before the first picture. The first round sets up the shadow cameras, the next ones see all that casts a shadow.
- `src/renderer.ts`: `drawnToTheEnd` waits for the graphics chip. On WebGL 2 the driver ends its work only when something is drawn.
- `src/cities/arequipa/start.ts`: when all this took more than 2 s, the driver knew nothing. Then the crowd, whose materials are new too, also arrives behind the card, and on WebGL 2 the first material of the next streets. At most 4 s.
- The page says "walking" and "residents ready", and the development tools appear, only when the game runs. Before, keys pressed at that moment could be lost.

- Repaired on the way, a fault of CORE_42: when somebody left before the first picture of them, Three failed and lost a frame (`usedTimes`).

No switch, no new asset. If a material fails or the driver does not answer in 30 s, the game starts as before.

## First visits

Laptop (Apple M4 Max, on its charger), Chrome 159 headless, 1440 × 900 at twice the pixels, quality High. Main with ENG_08 against this branch at `e0ca3ba`, five starts each, in turns. Every shader gets an addition far too small to see, different in each start ([visit.mjs](visit.mjs)). Medians.

| | WebGPU before | WebGPU now | WebGL 2 before | WebGL 2 now |
|---|---:|---:|---:|---:|
| The card goes away | 5.2 s | 11.3 s | 13.9 s | 10.5 s |
| **The picture moves for good** | 14.6 s | **11.3 s** | 15.1 s | **10.5 s** |
| Longest frame in 2 s of walking | 9,373 ms | 39 ms | 272 ms | 52 ms |
| Longest frame in one turn on the spot | 1,972 ms | 214 ms | 229 ms | 228 ms |

On WebGPU the card now stays 6.1 s longer, and that is the honest time: before, the game said it was ready and then stood still.

## Later visits

Five starts each on WebGPU and ten on WebGL 2, in turns, shaders unchanged. Medians.

| | WebGPU before | WebGPU now | WebGL 2 before | WebGL 2 now |
|---|---:|---:|---:|---:|
| The card goes away | 5,202 ms | 5,182 ms | 11,987 ms | 8,657 ms |
| Longest frame in 2 s of walking | 77 ms | 58 ms | 185 ms | 87 ms |

- On WebGL 2 about every second start of each build was slow, always one that came right after the other build. Its shaders had probably left the driver's store: 11.7 to 12.3 s before and 8.7 to 9.0 s now. The quick starts took 5.9 to 6.0 s before and 5.3 to 5.4 s now.
- In two earlier series the first WebGPU start of the old build stood still for 957 and 1,328 ms. The new one never did.

Files: [first, WebGPU](webgpu-first.json), [first, WebGL 2](webgl-first.json), [later, WebGPU](webgpu-known.json), [later, WebGL 2](webgl-known.json).

## Pictures

The tour with the clock standing still, drawn by `tools/capture.mjs`: day, afternoon, sunset, eruption and night, WebGPU and WebGL 2, two sizes. All 198 are identical at `c786f1a` (134 of the tour, 64 of the light set) ([same.mjs](same.mjs)).

This check was needed. An earlier version passed all tests but lost the light of the sky in reflections, so the fountain and the stone were too dark. Three had made that light while the player's materials were prepared, without drawing it. `tests/core_49.test.mjs` now guards it.

## Tests

At `c786f1a`: unit tests 1347 pass, 7 skipped, none fails. Browser tests 52 of 52, also "player moves", which failed after CORE_42.

After the timings only the repair for people who leave early was added.

## Not measured, and left over

- **Phones.** The limits of 2 s and 4 s were chosen on a laptop. A slow phone may take more than 2 s on later visits too. Then its card stays until the crowd is there, at most 4 s longer.
- Turning around on a first visit still has single frames of about 220 ms, for things that were behind the player. Other streets were not measured on a first visit.
- A first visit is imitated. A real one also has to download the game.
