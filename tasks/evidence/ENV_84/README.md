# ENV_84 • San Agustín from the plaza to Villalba, with its church

23 December 2026

**San Agustín opens from the square to Villalba, and Simón Bolívar and Villalba go on from Moral to meet it.** The church of San Agustín (DCC_21) stands at its mapped place. Its forecourt can be entered by the gate, and its door is closed. Calle Sucre is open along the church. Rails stand on Sucre at Z −3, on Cruz Verde at Z −57 and on San Agustín at X −252. It is in the ordinary game. `?agustin=off` gives the previous map, with the same hash (`d3a29404b82cc8887d93f0c9`, `tasks/evidence/ENV_80/off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

![Day on WebGL 2 above, night and rain on WebGPU below](other-renderers.jpg)

## Sources

Middle lines, mapped fronts and the outline of the church follow open map data (© OpenStreetMap contributors, ODbL 1.0). The church itself is described in `tasks/evidence/DCC_21`.

**Invented:** all other houses, kerbs and sidewalk widths, and the backs and roofs of the convent wing beside the church. The large lot west of Villalba between Moral and San Agustín stays open ground behind a guessed wall.

This covers what REF_12 and ENV_66 asked for, with open map data instead of a separate survey.

## Heights, all estimated

San Agustín falls 60 cm from the square to Bolívar, over about 106 m, with no step. From there on the ground keeps the level the game already had.

## Checks

- **Both ways:** the loop plaza, San Agustín, Villalba, Moral, Bolívar is walked and ridden in each direction. A walk goes through the gate to the church door and out. Railing, low wall and church stop a run. The walls have no gap (`tests/env_84.test.mjs`).
- **Bicycle:** its path in the test swings wide at the corner of Bolívar. A tighter path ran into the kerb and stopped, as kerbs do elsewhere in the game.
- **Paving:** 1,632,666 points, 10 cm apart, now including the outer edges of Moral. 88 have no ground of this paving. They lie in thin strips at the outer edges, where it meets other paving. 351 differ from the walking height by more than 3 cm, by 7 cm at most; 123 of them are at kerbs. The other 228 came with joining plain paving squares into 2 m ones.
- **Drawing rules (CORE_34):** 152 views on WebGPU by day and 152 on WebGL 2 at night (`same.mjs`), none differing. Earlier runs found places on the square where La Compañía, Santa Catalina, Mercaderes and General Morán were dropped too early. Those rules were widened.
- **Residents:** fourteen more.
- **Tests:** 1,225 passed (1,157 unit and 68 browser), 7 skipped, 0 failed.

Limits changed in tests: the paving of these streets may now have 70,000 triangles instead of 60,000 (it has 66,756). The limit of 150,000 for the park and the distant city stands. To stay under it (149,870), the ground cells of the distant city grew from 12 m to 24 m and its southern part was cut back.

## Weight

One lap at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`). The second lap is longer than the one of ENV_83, because it adds San Agustín.

| | Old city lap | Lap with Zela, Ugarte, Moral and San Agustín | The same with `&sectors` |
|---|---:|---:|---:|
| Triangles, median, millions | 3.15 | 2.80 | 2.80 |
| Triangles, 95 % of frames below, millions | 6.25 | 5.93 | 5.89 |
| Draws, median / 95 % | 211 / 375 | 181 / 360 | 181 / 361 |
| Geometry in graphics memory at the end | 459 MB | 542 MB | 490 MB |

ENV_83 ended at 438 MB, 510 MB and 457 MB. Standing at the start, the geometry is 152 MB, against 147 MB before.

Start-up, three runs each: 6.2 s, against 5.9 s for the previous map.

## Not measured

Frame time on any device, and anything on a phone. Memory grew by about 30 MB again, so the phone test should decide whether `&sectors` becomes the default there.
