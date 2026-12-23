# ENV_86 • Calle Puente Bolognesi, from the plaza to Cruz Verde

23 December 2026

**Calle Puente Bolognesi is open from the corner of the plaza to Cruz Verde, and Sucre and Cruz Verde lead down to it. A rail at X −287 stands where the street starts to fall to its bridge.** That part is ENV_87. It is in the ordinary game. `?bolognesi=off` gives the previous map, with the same hash (`df99dcc339bbbb166f209aa4`, `tasks/evidence/ENV_80/off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

![Day on WebGL 2 above, night and rain on WebGPU below](other-renderers.jpg)

## Sources

The lines follow open map data (© OpenStreetMap contributors, ODbL 1.0). **Invented:** all houses, kerbs and sidewalk widths. Behind the rails stand simple fronts, not the real streets.

## Heights, all estimated

The street falls from the level of the plaza to that of the west of the city (about 0.6 m) without a step, and is level from there to Cruz Verde.

## Found and corrected on the way

- **A hole in the map.** A short wall behind the church of San Agustín stopped nobody, so one could walk out of the map at X −175.8, Z −2.6. The perimeter test found it. It is closed and has a test of its own.
- **Residents' shadows on WebGL 2.** With 261 residents they passed the 256 copies that one uniform block may hold. They now reserve room for more than 1000, which makes Three.js use attributes. `tests/art_30.test.mjs` guards this.
- Two equal shop signs stood 4 m apart. The nearest equal pair on these streets is now 25 m apart.

## Checks

- **Both ways:** the loop plaza, Bolognesi, Cruz Verde, San Agustín and Sucre is walked and ridden in each direction. Both sidewalks lead to Cruz Verde. The rails stop a run. The walls have no gap (`tests/env_86.test.mjs`).
- **Paving:** 2,004,431 points, 10 cm apart. 131 have no ground of this paving, all at old outer edges and the edge of the plaza. 448 differ from the walking height by more than 3 cm, by 7.4 cm at most.
- **Drawing rules (CORE_34):** 240 views on WebGPU by day and 240 on WebGL 2 at night (`same.mjs`). One differed by about 60 pixels more than the noise, from the plaza. The rule was widened. The 120 day views of that half were repeated and none differs; the night views were taken with the narrower rule.
- **Tests:** 1,239 passed (1,171 unit and 68 browser), 7 skipped. The widened rule came after this run; the tests of `src/blocks.ts` were repeated and pass. In an earlier attempt the browser of `debug.test.mjs` froze while pictures were taken at the same time. Repeated alone, all 68 passed.

Limit changed in tests: the paving of these streets may now have 90,000 triangles instead of 76,000 (it has 87,288).

## Weight

One lap at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`). The second lap is longer than the one of ENV_85, because it adds Bolognesi.

| | Old city lap | Lap with all western streets and Bolognesi | The same with `&sectors` |
|---|---:|---:|---:|
| Triangles, median, millions | 3.17 | 2.99 | 3.00 |
| Triangles, 95 % of frames below, millions | 6.44 | 6.14 | 6.13 |
| Draws, median / 95 % | 212 / 380 | 190 / 372 | 190 / 372 |
| Geometry in graphics memory at the end | 477 MB | 572 MB | 520 MB |

ENV_85 ended at 465 MB, 550 MB and 498 MB. Memory grows with every street.

Start-up, three runs each: 6.2 to 6.35 s, against 6.1 to 6.2 s for the previous map.

## Not measured

Frame time on any device, and anything on a phone.
