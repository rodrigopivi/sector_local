# ENV_81 • Zela west and the north of Simón Bolívar

23 December 2026

**A closed walk joins Santa Catalina, Zela, Simón Bolívar, Villalba and Puente Grau.** Zela opens from Santa Catalina to Bolívar and, 55 m further south, from Bolívar to Villalba. Bolívar and Villalba end at rails just past Zela, at Z −419. It is in the ordinary game. `?bolivar=off` gives the previous map, with the same hash of rails, collision, floor, rain, residents, paving, houses and far ground (`c654e46fee17cf2d92758986`, `tasks/evidence/ENV_80/off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## Sources

Middle lines, the few mapped fronts and the outlines behind the convent's wall follow open map data (© OpenStreetMap contributors, ODbL 1.0). No photographs were used.

**Invented:** all 40 houses, doors, windows and signs, kerbs and sidewalk widths, the look and height (4.4 m) of the wall round the convent, and the plain blocks behind it. The map draws few houses at the street, so most widths are carried over from the nearest mapped front.

## Heights, all estimated

| Stretch | Length | Falls |
|---|---:|---:|
| Zela, Santa Catalina to Bolívar | 99 m | 0 |
| Bolívar, Puente Grau to the rail | 131 m | 5 cm |
| Zela, Bolívar to Villalba | 67 m | 0 |
| Villalba, old rail to the new one | 18 m | 5 cm |

These are the levels the game already had west of Santa Catalina, so every open street meets without a step.

## Found and corrected on the way

- **Loading:** the first paving took 2.4 s to build. Now 0.3 s.
- **Floor:** a strip about a centimetre wide had no floor where Zela leaves Santa Catalina.
- **Rain:** a few drops fell under cover at the mouth of Bolívar.

## Checks

- **Both ways:** the loop is walked and ridden in each direction without a step or a stop (`tests/env_81.test.mjs`). The walls have no gap.
- **Paving:** 301,732 points, 10 cm apart, none without ground.
- **Residents:** ten more, on the sidewalks.
- **Drawing rules (CORE_34):** 112 views on WebGPU by day and 112 on WebGL 2 at night (`same.mjs`). Two daytime views differ, by 33 and 27 of 57,600 pixels.
- **Tests:** see the card for the joint run with DCC_21 and DCC_22.

## Weight

One lap of the city at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`).

| | Old city lap | Lap with this loop |
|---|---:|---:|
| Triangles, median, millions | 3.03 | 2.58 |
| Triangles, 95 % of frames below, millions | 5.44 | 5.18 |
| Draws, median / 95 % | 207 / 354 | 171 / 325 |
| Geometry in graphics memory at the end | 402 MB | 456 MB |

The old lap held 387 MB before the new convent and church. Start-up, three runs each on the same Mac with a software renderer: 5.7 s, against 5.5 s for the previous map.

## Not measured

Frame time on any device, and anything on a phone.
