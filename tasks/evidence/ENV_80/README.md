# ENV_80 • Villalba and the road around the park

23 December 2026

**The player can walk or ride from Avenida La Marina round Parque Héroes Navales up to Puente Grau, cross the open corner, and go down Calle Villalba to a rail just before Zela.** It is in the ordinary game. `?villalba=off` gives the previous map: rails, collision, floor, rain, residents, paving, houses, park and far ground have the same hash as before (`248e0b731c6601acaeb8a83d`, `off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## Sources

Streets, the wall beside the park road and the fronts of Villalba follow open map data read on 23 December 2026 (© OpenStreetMap contributors, ODbL 1.0). Rodrigo's screenshots of the corner were looked at to know what stands there. None is in the repository and nothing was traced from them.

**Seen on the screenshots, sizes estimated:** the wide corner, the white one-storey house with its black foot and barred windows, the double row of stone arches joined by beams, the green lamps, the curved park wall with balusters, the pillars before the bridge.

**Invented:** every other house, the number of arches (13), doors and windows, trees, widths and kerbs.

## Slopes, all estimated

Both ends keep the levels of ENV_77. The road between them climbs evenly (`slope.mjs`).

| Stretch | Length | Climbs | Steepest |
|---|---:|---:|---:|
| Park road, La Marina to the corner | 192 m | 12.8 m | 8.6 % |
| Corner and Calle Villalba | 120 m | 0 | 0 % |

The inside of the bend stays under 10 %, above which the bicycle takes a slope for steps.

## Found and corrected on the way

- **Riding:** the bicycle stopped dead in the bend, where the height jumped at the corners of an angular line. The line is now rounded.
- **Start-up:** the first version added 2 seconds. Distances are now found with far less work and the start takes as long as before (5.5 s against 5.5 s, three runs each, Mac, software renderer).

## Checks

- **Both ways:** walked and ridden between La Marina and the corner, Villalba to its rail and through the arches, without a step or a stop (`tests/env_80.test.mjs`).
- **No way out:** a trace of every reachable position on both levels finds no gap.
- **Paving:** 1.63 million points, 10 cm apart. 37 have no ground, all within a metre of one house corner at X −256, Z −561.
- **Residents:** eight more.
- **Drawing rules (CORE_34):** 60 views on WebGPU by day and 60 on WebGL 2 at night. One differs, by 36 of 57,600 pixels.
- **Tests:** together with DCC_19 and DCC_20, 1,185 passed, 7 were skipped, none failed. One browser test (`gen_34`) allows 0.7 seconds of walking just after loading and fails now and then on a busy Mac, on the previous version too. It passed in the last run.

## Weight

One lap of the city at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`), before the new convent and church were merged. The lap of ENV_77 is given for comparison.

| | Old city lap, now | Lap with the crossing (ENV_77) | Lap with the crossing, park road and Villalba |
|---|---:|---:|---:|
| Triangles, median, millions | 3.03 | 2.14 | 2.25 |
| Triangles, 95 % of frames below, millions | 5.44 | 4.91 | 5.17 |
| Draws, median / 95 % | 206 / 353 | 165 / 309 | 166 / 316 |
| Geometry in graphics memory at the end | 387 MB | 428 MB | 441 MB |

With the new convent and church: 2.22 and 5.10 million triangles, the same draws and memory.

## Not measured

Frame time on any device, and anything on a phone. The park road has no lamps and its asphalt does not turn glossy in the rain.
