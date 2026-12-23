# ENV_72 • Jerusalén to Ugarte

23 December 2026

**You can now walk and ride on from Moral along Jerusalén to Ugarte, and back along Ugarte to San Francisco.** It is open in the ordinary game. `?ugarte=off` gives the previous map exactly (same hash of buildings, ground, rails, collision, rain and residents: `2af3061889b138acc7ac6d3b`). Rodrigo has not judged the pictures yet.

![Day, WebGPU](day.jpg)

![Night and rain, WebGL 2](night-rain-webgl.jpg)

## What is mapped and what is not

| | Source |
|---|---|
| Building lines and corners | Open map data of [REF_11](../REF_11/README.md) (© OpenStreetMap contributors, ODbL 1.0), read with `map.mjs` |
| Straight walls across the gaps between buildings | Invented, so the street closes |
| Kerbs, sidewalk widths, rails | Provisional |
| Heights | Provisional. They repeat San Francisco's slope at the same distance north |
| Houses, doors, colours, signs | Invented by the generator, with the types of GEO_12 |

**The doubtful corner.** The map leaves 5.4 m between buildings on Jerusalén for the first 16 m past Moral, beside way 534024836. Its neighbours stand about 4 m further back. The game follows the map: a 3.9 m road with two sidewalks of 0.7 to 0.8 m. One photograph looking north from the Jerusalén and Moral corner would settle it. Everywhere else the space between houses is 8 to 11 m.

## Checks

- **Loop:** walked and ridden both ways without a step, a stop or a gap at either join (`tests/env_72.test.mjs`).
- **Rails:** the ones at Moral and Ugarte are gone. Santa Marta and Jerusalén past Ugarte have new ones, and both hold a sprint jump. The street goes on in view behind them.
- **Residents:** eight more, on the four new sidewalks.
- **Rain:** reaches the new streets and both joins, not the houses.
- **Drawing rules (CORE_34):** 276 views on and around the block by day, at sunset on WebGL 2 and at night look the same as with everything drawn. The first run found about twenty that did not, and the rules were corrected.
- **All test files:** 1,082 passed, 0 failed, 7 skipped (they need Blender or private files). In the full run one test still expected the old count of residents. It was corrected and passes on its own.

## Cost

One lap with phone settings on a laptop. The first two rows ride the old streets only.

| | M triangles median / 95 % | Draws | Geometry at the end, WebGPU | WebGL 2 |
|---|---:|---:|---:|---:|
| Before | 2.93 / 5.31 | 195 / 344 | 372 MB | 325 MB |
| Now | 2.93 / 5.33 | 195 / 344 | 388 MB | 339 MB |
| Now, `?sectors` | 2.93 / 5.32 | 195 / 343 | 341 MB | 293 MB |
| New loop only | 1.77 / 3.91 | 136 / 273 | 330 MB | 292 MB |

- The new block adds 14 to 16 MB and nothing to what the old streets draw.
- With `?sectors` the streets still end at 39 MB, inside the budget.
- **Frame time was not compared, and no phone was used.**

## Next

- The photo walk (ENV_71) and the corner photograph.
- Jerusalén 3 and Zela east are next in REF_11.
