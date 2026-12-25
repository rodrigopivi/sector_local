# CORE_49 — A first visit without a standstill

25 December 2026. On a first visit the graphics driver knows none of the shaders of the game. [CORE_42](../CORE_42/README.md) found that WebGPU then stood still for more than 9 s right after the player "can walk". Now the loading card stays until the first picture really moves, and the wait itself is shorter.

## Cause

The first frame that is drawn asks for every material of the city, its shadows and its effects. In a drawn frame Three asks for them one by one, and the driver finishes each before the next. WebGPU also has a way to ask without waiting, and then the driver works on several at a time.

| Asked for before the walk, WebGPU | At once, one by one | Beside each other |
|---|---:|---:|
| Before | 409 | 9 |
| Now | 5 | 414 |

The five that are left belong to Three itself and only make smaller copies of textures. Of the 410 at the start, 271 draw shadows. What makes them differ was not studied, because sharing them was not needed any more.

## Change

- `src/gradualDraws.ts`: `prepare(frame)` goes through a whole frame, asks for its materials beside each other and draws nothing.
- `src/lighting.ts`: does that at most four times before the first picture. The first round sets up the shadow cameras, the next ones see all that casts a shadow.
- `src/renderer.ts`: `drawnToTheEnd` waits for the graphics chip. On WebGL 2 the driver ends its work only when something is drawn.
- `src/cities/arequipa/start.ts`: when all this took more than 2 s, the driver knew nothing. Then the crowd, whose materials are new too, also arrives behind the card, for 4 s at most.
- The page says "walking" and "residents ready", and the development tools appear, only when the game runs. Before, keys pressed at that moment could be lost.

No switch, no new asset. If a material fails or the driver does not answer in 30 s, the game starts as before.

## First visits

Laptop (Apple M4 Max, on its charger), Chrome 159 headless, 1440 × 900 at twice the pixels, quality High. Main with ENG_08 against this branch at `bf69587`, five starts each, in turns. Every shader gets an addition far too small to see, different in each start ([visit.mjs](visit.mjs)). Medians.

| | WebGPU before | WebGPU now | WebGL 2 before | WebGL 2 now |
|---|---:|---:|---:|---:|
| The card goes away | 5.2 s | 10.9 s | 14.1 s | 9.9 s |
| **The picture moves for good** | 14.6 s | **10.9 s** | 15.2 s | **9.9 s** |
| Longest frame in 2 s of walking | 9,419 ms | 33 ms | 281 ms | 45 ms |
| Longest frame in one turn on the spot | 1,975 ms | 220 ms | 230 ms | 228 ms |

On WebGPU the card now stays 5.7 s longer, and that is the honest time: before, the game said it was ready and then stood still.

## Later visits

Ten starts each, in turns, shaders unchanged. Medians.

| | WebGPU before | WebGPU now | WebGL 2 before | WebGL 2 now |
|---|---:|---:|---:|---:|
| The card goes away | 5,252 ms | 5,219 ms | 11,338 ms | 8,004 ms |
| Longest frame in 2 s of walking | 66 ms | 56 ms | 184 ms | 66 ms |

- On WebGL 2 every second start of each build was slow, always the one that came right after the other build. Its shaders had probably left the driver's store: 11.3 to 11.9 s before and 8.0 to 8.5 s now. The other five took 5.95 to 6.0 s before and 5.4 s now.
- One WebGPU start before stood still for 957 ms. None did now.

Files: [first, WebGPU](webgpu-first.json), [first, WebGL 2](webgl-first.json), [later, WebGPU](webgpu-known.json), [later, WebGL 2](webgl-known.json).

## Pictures

PICTURES

## Tests

TESTS

After the timings only the order of the messages of the page changed (`bf69587` to the tested commit), not the preparation.

## Not measured, and left over

- **Phones.** The limits of 2 s and 4 s were chosen on a laptop. A slow phone may take more than 2 s on later visits too. Then its card stays until the crowd is there, at most 4 s longer.
- Turning around on a first visit still has single frames of about 220 ms, for things that were behind the player. Other streets were not measured on a first visit.
- A first visit is imitated. A real one also has to download the game.
