# ENV_87 • La Marina to Puente Bolognesi, and the climbs to Villalba

23 December 2026

**Avenida La Marina goes on south from its old rail, under Puente Bolognesi, to a rail at Z 88. Ugarte, Moral and San Agustín climb from it to Villalba. Calle Puente Bolognesi goes down from Cruz Verde and over its bridge (DCC_24) to a rail on the far side.** It is in the ordinary game. `?marinasur=off` gives the previous map, with the same hash (`f175c67d88e67b6b5016f18e`, `tasks/evidence/ENV_80/off.mjs`).

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

![Day on WebGL 2 above, night and rain on WebGPU below](other-renderers.jpg)

## Sources

Streets, both roads of La Marina and the river follow open map data (© OpenStreetMap contributors, ODbL 1.0). The bridge has its own survey (`references/puente-bolognesi`).

**Invented:** every house and tree, the walls round the large empty lot between Moral and San Agustín, kerbs and widths, the city on the west bank and what stands behind the rails. The map draws no buildings here. Not modelled: the stair at the north side of the bridge and the weir. So there is no way between the avenue and the bridge except by the streets.

## Heights, all estimated

| | Climb |
|---|---:|
| Ugarte | 16.6 % |
| Moral | 12.7 % |
| San Agustín | 10.0 % |
| Bolognesi, Cruz Verde to the bridge | 6.3 % |

La Marina falls evenly towards the bridge. The city stays level as far as Villalba and Cruz Verde, so the whole fall lies west of them. Real slopes may begin earlier and be gentler.

## What changed for the slopes

- **Bicycle:** it took any climb above 10 % for a flight of steps. A profile that nowhere rises 3 cm within 10 cm now counts as a slope. Kerbs and stairs still stop it (`tests/bicycle.test.mjs`, `tests/env_87.test.mjs`).
- **Houses:** each has a base that goes on below its doorstep, and lot walls step down with the street. La Marina meets the streets at an angle, so on three corners a garden wall takes the last metres; a house would have stood on the sidewalk.
- **Collision has three levels:** city, bridge and avenue. Pillars under the bridge no longer stop feet on it, and its railing does not stop feet below.
- **The car on Moral** drives down to La Marina and waits at the corner. It is taken away only when the player is more than 55 m from it.
- **Residents:** ten more, on the climbs. None on La Marina.

## Checks

- **Both ways:** four loops (Ugarte and Moral, Moral and San Agustín, under the bridge, over the bridge), walked and ridden in each direction without a step or a stop. No reachable point on any of the three levels leaves the open ground (30 cm grid). The rails stop a run (`tests/env_87.test.mjs`).
- **Ground:** 564,806 points, 20 cm apart, avenue and streets together (`ground.mjs`). 153 have no ground, all at the edge of the deck under its railing. 1,310 differ from the walking height by more than 4 cm, by 13 cm at most, nearly all where the three streets meet the avenue.
- **Drawing rules (CORE_34):** 296 views on WebGPU by day and 296 on WebGL 2 at night (`same.mjs`). The river bank was missing in two places. The rule was widened, that half repeated on both, and none differs.
- **Tests:** 1,273 passed (1,205 unit and 68 browser), 7 skipped, on the final code. Pictures, laps and drawing rules were taken shortly before two last changes: rain at the mouths of the streets, and the faster search for the nearest piece of the river.

Limits changed in tests: the paving of these streets may now have 120,000 triangles instead of 90,000 (it has 117,310). The river to the bridge has a limit of its own, 45,000 (37,192), and so has the scenery beside the avenue, 95,000 (85,154). The limits of the older river and of the distant city stand.

## Weight

One lap at phone settings on a Mac, headless Chrome, WebGPU (`loop.mjs`). The second lap is longer than the one of ENV_86, because it adds La Marina and the bridge.

| | Old city lap | Lap with everything in the west and La Marina | The same with `&sectors` |
|---|---:|---:|---:|
| Triangles, median, millions | 3.20 | 3.14 | 3.15 |
| Triangles, 95 % of frames below, millions | 6.32 | 6.16 | 6.16 |
| Draws, median / 95 % | 205 / 378 | 195 / 363 | 195 / 364 |
| Geometry in graphics memory at the end | 499 MB | 607 MB | 555 MB |

ENV_86 ended at 477 MB, 572 MB and 520 MB. **Memory is the open risk for phones:** it has grown with every street, and no phone has tried this map.

Start-up, three runs each: 6.3 s, against 6.2 to 6.3 s for the previous map. The first version needed 8.9 s. For every point it looked at every piece of the river, which now has more of them. Pieces too far away are skipped now. 400,000 random points gave the same answers as before.

## Known limits

La Marina has no street lamps, as on its northern part, so it is dark at night. Its road does not look wet in rain. After rain is switched on for the first time, about 15 s pass before it falls, against 12 s on the previous map (one run each, on a busy Mac). The time grows with the map.

## Not measured

Frame time on any device, and anything on a phone.
