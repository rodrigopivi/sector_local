# ENV_75 • The loop by Puente Grau

23 December 2026

**From the park of San Francisco you can now walk north to Puente Grau, west to Santa Catalina, and back down past the monastery.** It is 187 m of new street and one more round trip, in the ordinary game. `?grau=off` gives the previous map: rails, collision, floor, rain, residents, ground, San Francisco and Santa Catalina have the same hash as main before this card (`e6e9a1306977549730c53306`, `off.mjs`). Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## What is mapped and what is not

| | Source |
|---|---|
| Building lines and corners | Open map data of [REF_11](../REF_11/README.md) (© OpenStreetMap contributors, ODbL 1.0), drawn with `map.mjs` |
| Floors on the north side of Puente Grau | The map: one floor from X −32 to 16, two from X −52 to −32 |
| Long wall east of the lane | The mapped boundary of the church's grounds. Its height, 4.5 m, is a guess |
| Kerbs, sidewalk widths, rails | Provisional |
| Heights | **Not measured.** The road keeps the ground the game already had: level along the lane, then 60 cm down to Santa Catalina |
| Houses, doors, colours, signs | Invented by the generator |

**Invented walls**, straight lines where the map draws no building at the street:

| Street | Side | Between | Length |
|---|---|---|---:|
| Lane north of the park | west | Z −484 and −544 | 61 m. A building stands 1 to 3 m behind part of it |
| Puente Grau | south | X −13.4 and −6.8 | 7 m |
| Puente Grau west of Santa Catalina | both | up to the rail | 16 m and 9 m |
| Santa Catalina | west | Z −513.6 and −507.2, −550.1 and −545.3, and joints under 4 m | 11 m |
| Santa Catalina past Puente Grau | both | up to the rail | 8 m and 13 m |

At Z −504 the east side steps 3.9 m towards the street. The older part of the game's street is wider there than the map.

## Checks

- **Loop:** walked and ridden both ways without a step or a stop (`tests/env_75.test.mjs`). The kerb is lowered where the lane meets Puente Grau.
- **No way out:** a trace of 375,000 positions on the new streets found no gap. The older test of the whole perimeter now reaches past the new streets too.
- **Rails:** new ones close Puente Grau both ways and Santa Catalina to the north. They hold a sprint jump.
- **Residents:** seven more. **Rain** reaches the streets and both joins, not the houses.
- **Drawing rules (CORE_34):** 240 views on WebGPU by day and WebGL 2 at night. One differs, by 46 pixels: the passage's terraces seen from (−60, −200) at night. That piece and its rule are older than this card.
- **All test files:** 1,128 passed, 0 failed, 0 cancelled, 7 skipped.

## Cost

One lap with phone settings on a laptop. The first two rows ride the old streets only.

| | M triangles median / 95 % | Draws | Geometry at the end, WebGPU | WebGL 2 |
|---|---:|---:|---:|---:|
| Before | 3.00 / 5.47 | 197 / 352 | 363 MB | 337 MB |
| Now | 3.00 / 5.40 | 199 / 351 | 370 MB | 345 MB |
| New loop only | 1.83 / 3.69 | 144 / 281 | 258 MB | not measured |

The streets add 7 to 8 MB. **Frame time was not compared, and no phone was used.**

## Next

Puente Grau goes on west to the bridge over the Chili. It drops towards the river, and we have no heights and no bridge model. East to Jerusalén (192 m) needs neither.
