# ENV_73 • Jerusalén to Zela

23 December 2026

**You can now go on from Ugarte along Jerusalén to Zela, and back along Zela to the church square.** With this, the three blocks of the REF_11 build order are open: 645 m of new street and three more round trips since the start. It is in the ordinary game. `?zela=off` gives the previous map exactly (same hash of buildings, ground, rails, collision, rain and residents, `off.mjs`: `66178f6f89ac756a2f05f4e2`). Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## What is mapped and what is not

| | Source |
|---|---|
| Building lines and corners | Open map data of [REF_11](../REF_11/README.md) (© OpenStreetMap contributors, ODbL 1.0), read with `map.mjs` |
| Kerbs, sidewalk widths, rails | Provisional |
| Heights | Provisional. They repeat San Francisco's slope at the same distance north |
| Houses, doors, colours, signs | Invented by the generator, with the types of GEO_12 and the balcony of DCC_14 |

The map draws only part of the buildings here. **These stretches of wall are straight lines I added to close the street:**

| Street | Side | Between | Length |
|---|---|---|---:|
| Zela | north | X 92.8 and 129.6 | 37 m |
| Zela | north | X 165.6 and 188.4 (the Jerusalén corner) | 23 m |
| Zela | south | X 92.8–98.2, 98.2–103.1, 114.9–122.5, 127.6–146.9 and 166.6–176.3 | 48 m in five parts |
| Jerusalén | west | Z −325 to −340, −355 to −368, −383 to −396 | 41 m in three parts |
| Jerusalén | east | Z −325 to −341, −354 to −368 | 31 m in two parts, and joints under 4 m |
| Jerusalén past Zela | west | up to the rail | 10 m |

On the north side of Zela, west of X 129.6, the nearest mapped building stands about 13 m back. There may be a yard or a car park. Photographs of both sides of Zela would settle it. They are not in the list of the photo walk (ENV_71), which covers Jerusalén and Moral.

## Checks

- **Loop:** walked and ridden both ways without a step, a stop or a gap at either join (`tests/env_73.test.mjs`).
- **Rails:** the ones on Jerusalén past Ugarte and at the east end of Zela are gone. Calle Mariano Melgar and Jerusalén past Zela have new ones, and both hold a sprint jump.
- **Residents:** eight more, on the four new sidewalks. **Rain** reaches the new streets and both joins, not the houses.
- **Drawing rules (CORE_34):** 336 views on and around the block look the same as with everything drawn, by day, and at night on WebGL 2. A first run by day and at sunset had one difference, at a point inside a block of houses where nobody can stand. It was replaced by one in the church square.
- **All test files:** 1,098 passed, 0 failed, 0 cancelled, 7 skipped (they need Blender or private files).

## Cost

One lap with phone settings on a laptop. The first three rows ride the old streets only.

| | M triangles median / 95 % | Draws | Geometry at the end, WebGPU | WebGL 2 |
|---|---:|---:|---:|---:|
| Before | 2.93 / 5.33 | 195 / 344 | 330 MB | 306 MB |
| Now | 2.94 / 5.56 | 196 / 348 | 343 MB | 317 MB |
| Now, `?sectors` | 2.94 / 5.50 | 195 / 347 | 293 MB | 267 MB |
| New loop only | 1.78 / 4.04 | 124 / 293 | 285 MB | 269 MB |

- The block adds 11 to 13 MB. After CORE_35 the city still holds less than before Jerusalén went past Moral (372 and 325 MB).
- **Frame time was not compared, and no phone was used.**

## Next

Step 4 of REF_11 goes round Plaza San Francisco by Puente Grau. Codex's brief says to leave Puente Grau for later, so step 5, General Morán and San Juan de Dios, is the next one that is free. La Compañía stands there and needs its own model from photographs.
