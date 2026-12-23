# ENV_69 • Jerusalén opened behind a switch

22 December 2026 · street data: [REF_15](../REF_15/README.md) · photo list: [44 shots](../REF_15/PHOTOS.md)

Jerusalén can be walked from Mercaderes to Moral, and Moral from Jerusalén to San Francisco. That closes a circuit through the plaza. **The ordinary map keeps its closed ends** until Rodrigo has seen the result.

## Try it

`npm run dev`, then open `/?play&jerusalen`. Walk east along Mercaderes and turn left at the first crossing after Peral's block, at the SUNAT corner. The switch is ignored in the campaign and in `pilot` mode.

## What is evidence and what is not

| Part | Source |
|---|---|
| Wall lines and corners, SUNAT corner at x 193.5 | Building outlines, © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Mapped, not surveyed |
| One-way directions, cycle lane | OpenStreetMap, as catalogued in REF_15 |
| Kerbs, road width 5.2 m, sidewalk widths | Provisional. The west sidewalk of Jerusalén was set to at least 1.7 m, because a centred road left 1.2 m near Moral |
| Heights | No measurement. The two levels already in the game are joined by one slope of 0.18 % on Jerusalén. Moral stays level |
| Every door, window, colour, sign, balcony and floor count | **Invented** with the GEO_07 rules and the shared facade writer, until the photographs exist |

The six-storey building mapped at x 128.7 to 140.7 on Moral is drawn as an ordinary house. The SUNAT building is not modelled.

## What closes the street now

Rails at z −202 on Jerusalén and at x 208 on San José. The cars on Moral start behind the San José rail. The real traffic also arrives from Jerusalén, and there are no cars on Jerusalén yet.

## Pictures

Residents are drawn, but few are near these cameras. High quality, 960 × 540 each.

![Morning, WebGPU](day.jpg)
![Rain at night, WebGPU](rain-night-webgpu.jpg)
![Rain at night, WebGL 2](rain-night-webgl.jpg)

Critique

- The street reads as part of the same town. Both sightlines end in houses and the mountains, not in empty ground.
- The houses are regular. Real fronts here are likely more mixed, with modern shopfronts and wider entrances.
- Where one front stands forward of the next, the return is a blank wall. The largest is beside the SUNAT block.
- The old grey corner block and the car portal on San José are plain, as on the other closed ends.
- Parts of the east sidewalk are darker at night, because only every second house has a lamp.

## Checks

| Check | Result |
|---|---|
| Ordinary map | Mercaderes and San Francisco geometry, rails, collision, floor heights and rain cover hash the same as main (`same.mjs`) |
| Walking | Both sidewalks and the road, Mercaderes to San Francisco, both directions. Largest height change in one step 4.6 cm |
| Leaks | 3,896 runs with jumps, outward in eight directions from a 2.3 m grid: nobody left the open ground. The test repeats a coarser grid |
| Bicycle | Rides Mercaderes to San Francisco and back without a stop |
| Residents | Ten on four sidewalk paths. In a simulated minute nobody touched a wall or stepped onto the road. They do not cross Moral |
| Rain | Falls and wets the road on both renderers |
| Focused tests | 10 of 10 (`tests/env_69.test.mjs`) |
| `npm test` | 982 passed, 1 failed: the bicycle CPU comparison in `riding.integration.test.mjs`, while other jobs loaded the machine. That file then passed 3 of 3 alone |

One WebGL 2 run logged "uniform buffer that is too small" once. The message is the one in CORE_30, the plaza greeter's first draw. It was not traced again here.

## Cost

Draw calls and triangles, closed / open, phone settings on a laptop (`cost.mjs`):

| View | Draws | Triangles, millions |
|---|---|---|
| Plaza | 444 / 437 | 8.09 / 8.10 |
| Mercaderes, looking east | 241 / 262 | 5.19 / 5.70 |
| Moral, looking east | 303 / 327 | 5.86 / 6.44 |
| Moral and Jerusalén corner | 440 / 458 | 8.11 / 8.52 |

Scene geometry grows from 319 to 338 MB in memory, with nothing else loaded.

**Frame times are inconclusive.** The street cannot be switched within one session, and two equal runs differed by up to 43 % even on a quiet machine. The medians of open and closed overlap. With phone settings every p95 lay below 15 ms in the quiet runs, open or closed. A small cost could hide in this noise.

## Not done

- No physical phone.
- Streaming (`?sectors`) was not tried together with this switch. The 19 MB matter for its budget.
- A bicycle rolls on the new cobbles as if they were paving (`src/vehicles/surface.ts` is outside this card).
- No cars on Jerusalén, no named landmarks, no measured slope.

## Next

ENV_71 dresses the fronts from the photographs. ENV_70 covers the blocks beyond the two rails.
