# ENV_82 • Ugarte west of Santa Catalina

23 December 2026

**Ugarte opens from Santa Catalina to Simón Bolívar and from Bolívar to Villalba, and both of those go on from Zela to meet it.** Rails stand on Bolívar at Z −272 and on Villalba at Z −297. It is in the ordinary game. `?ugarteoeste=off` gives the previous map, with the same hash (`9e0bd8718a22eab25bd59f8f`, `tasks/evidence/ENV_80/off.mjs`). The paving of ENV_81 is built in a new way, with the same surface, and is not part of that hash.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## Sources

Middle lines, mapped fronts and the outlines of the convent's buildings follow open map data (© OpenStreetMap contributors, ODbL 1.0). No photographs were used.

**Invented:** the 57 new houses, kerbs, sidewalk widths, and the look and height (4.4 m) of the convent's wall along Bolívar and Ugarte. The convent's buildings behind it are plain blocks on their mapped outlines. The map draws no fronts on Villalba here, so its width is carried over from further north.

## Heights, all estimated

The ground keeps the slope the game already had: from Zela to Ugarte it falls 50 cm in 120 m, on Bolívar and Villalba alike. Ugarte is level.

## Found and corrected on the way

- **Paving:** the grid of ENV_81 split squares all along the kerbs. It now cuts them along the kerb. Both steps together take 0.12 s to build and 35,000 triangles. ENV_81 alone took 0.3 s and 41,000.
- **Convent:** one mapped building stood through the wall and was moved 80 cm inside.

## Checks

- **Both ways:** the loop Ugarte, Villalba, Zela, Bolívar is walked and ridden in each direction (`tests/env_82.test.mjs`). The walls have no gap.
- **Paving:** 736,608 points, 10 cm apart. One on an outer edge has no ground.
- **Drawing rules (CORE_34):** 120 views on WebGPU by day and 120 on WebGL 2 at night, none differs (`same.mjs`).
- **Residents:** ten more.
- **Tests:** 1,210 passed, 7 skipped. In the full run four browser tests failed. Two expected every place in the debug menu to be above the plaza's level and were corrected. Two missed a time limit while the Mac was busy (`gen_34`, and `plaza`, which allows 10 seconds for the first picture). All four pass when their files run alone.

## Weight

One lap at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`).

| | Old city lap | Lap with Zela and Ugarte |
|---|---:|---:|
| Triangles, median, millions | 3.05 | 2.36 |
| Triangles, 95 % of frames below, millions | 5.64 | 5.19 |
| Draws, median / 95 % | 206 / 357 | 167 / 315 |
| Geometry in graphics memory at the end | 418 MB | 481 MB |

The old lap held 402 MB before this step. Start-up, three runs each: 6.0 s, and 6.0 s for the previous map.

## Not measured

Frame time on any device, and anything on a phone. Graphics memory grows by 15 to 25 MB with each step.
