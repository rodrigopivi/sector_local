# ENV_83 • Moral west of Santa Catalina, with Casa del Moral

23 December 2026

**Moral opens from Santa Catalina to Villalba, and Simón Bolívar and Villalba go on from Ugarte to meet it.** Casa del Moral (DCC_22, DCC_23) stands on the corner with Bolívar. Its door is open, and the passage and patio can be walked. Rails stand on Bolívar at Z −150, on Villalba at Z −174 and on Moral at X −252. It is in the ordinary game. `?moraloeste=off` gives the previous map, with the same hash (`2d7b49c1089714dc537fac6b`, `tasks/evidence/ENV_80/off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

![Day on WebGL 2 above, night and rain on WebGPU below](other-renderers.jpg)

## Sources

Middle lines, mapped fronts and the outline of Casa del Moral follow open map data (© OpenStreetMap contributors, ODbL 1.0). The house itself follows public domain photographs, see `tasks/evidence/DCC_23`.

**Invented:** all other houses, kerbs and sidewalk widths. The map draws no fronts on Villalba here, so its width is carried over from further north. The map shows Moral wider in front of Casa del Moral, and the game follows that.

## Heights, all estimated

The ground keeps the slope the game already had: from Ugarte to Moral it falls about 35 cm in 100 m. Casa del Moral is level, with its threshold on the sidewalk.

## The car

The car of Moral now drives on past Casa del Moral and leaves at the last rail, through a gap that stops people. The pauses between cars are shorter, because each drive takes longer.

## Checks

- **Both ways:** the loop Moral, Villalba, Ugarte, Bolívar is walked and ridden in each direction. A walk goes in through the door of Casa del Moral, round the patio and out. The walls have no gap (`tests/env_83.test.mjs`).
- **Paving:** 759,536 points, 10 cm apart. One on an outer edge has no ground, the same as before.
- **Drawing rules (CORE_34):** 128 views on WebGPU by day and 128 on WebGL 2 at night (`same.mjs`). 255 did not differ. One lost 27 pixels of a distant roof. The rule was widened, and that half of the day views was repeated with none differing. The first run had found six views that differed, because the city shows above the low house.
- **Residents:** eleven more.
- **Tests:** 1,217 passed, 7 skipped, 0 failed, in one run together with DCC_23.

## Weight

One lap at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`). The second lap is longer than the one of ENV_82, because it adds Moral.

| | Old city lap | Lap with Zela, Ugarte and Moral | The same with `&sectors` |
|---|---:|---:|---:|
| Triangles, median, millions | 3.06 | 2.65 | 2.65 |
| Triangles, 95 % of frames below, millions | 5.96 | 5.29 | 5.31 |
| Draws, median / 95 % | 207 / 363 | 174 / 330 | 174 / 330 |
| Geometry in graphics memory at the end | 438 MB | 510 MB | 457 MB |

ENV_82 ended at 418 MB and 481 MB. Start-up, three runs each: 5.7 s, against 5.6 s for the previous map.

## Not measured

Frame time on any device, and anything on a phone. Memory keeps growing by 20 to 30 MB with each step, so the phone test should decide whether `&sectors` becomes the default there.
