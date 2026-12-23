# ENV_85 • The first part of Cruz Verde

23 December 2026

**South of San Agustín, Villalba goes on as Calle Cruz Verde. About 120 m of it are open, up to a rail at Z 46, just before the corner with Francisco Bolognesi.** The rail on San Agustín moved from X −252 to −262, because the corner with Cruz Verde needs the room. It is in the ordinary game. `?cruzverde=off` gives the previous map, with the same hash (`f2dd187ba0ec35d71b828d75`, `tasks/evidence/ENV_80/off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

![Day on WebGL 2 above, night and rain on WebGPU below](other-renderers.jpg)

## Sources

The line follows open map data (© OpenStreetMap contributors, ODbL 1.0), with one change. For the first 50 m the map's middle line runs only about 2 m from the mapped front of the house on the east corner. The game keeps that front and moves the middle of the street up to about 3 m west. The front points straight at the map's next bend, so the street is straight up to there. From the bend on it is the map's own line.

**Invented:** all houses, kerbs and sidewalk widths. The map draws no other front here, so the width is carried over from Villalba. Beyond the rail stand simple fronts, not the real corner.

## Heights, all estimated

The street is level, at the height the game already had at San Agustín.

## Lamplight

The map of the lamps' light on the ground ended at Z −36, so the south of Cruz Verde was dark under lit lamps. It now reaches Z 84. This takes about 0.5 MB more. The corner of La Compañía stays dark: there are no street lamps on it.

## Checks

- **Both ways:** the way from Villalba to the rail is walked and ridden in each direction. Both sidewalks lead round the corner at San Agustín. The rails stop a run. The walls have no gap (`tests/env_85.test.mjs`).
- **Paving:** 1,744,471 points, 10 cm apart. The same 88 as in ENV_84 have no ground of this paving, none of them on Cruz Verde. 381 differ from the walking height by more than 3 cm, by 7 cm at most.
- **Drawing rules (CORE_34):** 176 views on WebGPU by day and 176 on WebGL 2 at night (`same.mjs`), none differing. The day views were taken before the lamplight was extended, which changes no geometry.
- **Shop signs:** no two equal ones within 30 m along the street.
- **Residents:** four more.
- **Tests:** 1,231 passed (1,163 unit and 68 browser), 7 skipped. In the full run `plaza.test.mjs` missed its 10 second limit for the first picture on the busy Mac. Repeated alone it passed.

Limits changed in tests: the paving of these streets may now have 76,000 triangles instead of 70,000 (it has 72,596). The limit of 150,000 for the park and the distant city stands (149,814). For that, the ground cells of the distant city grew from 24 m to 32 m.

## Weight

One lap at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`). The second lap is longer than the one of ENV_84, because it adds Cruz Verde.

| | Old city lap | Lap with Zela, Ugarte, Moral, San Agustín and Cruz Verde | The same with `&sectors` |
|---|---:|---:|---:|
| Triangles, median, millions | 3.15 | 2.83 | 2.84 |
| Triangles, 95 % of frames below, millions | 6.28 | 5.90 | 5.90 |
| Draws, median / 95 % | 212 / 373 | 182 / 361 | 182 / 361 |
| Geometry in graphics memory at the end | 465 MB | 550 MB | 498 MB |

ENV_84 ended at 459 MB, 542 MB and 490 MB.

Start-up, three runs each: 6.0 s, the same as the previous map.

## Not measured

Frame time on any device, and anything on a phone.
