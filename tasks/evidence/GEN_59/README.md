# GEN_59 — Three new streets from data

26 December 2026. Laptop, headless Chrome.

Calle Sucre, Calle Palacio Viejo and Calle Cruz Verde are open south of Bolognesi. Together they close a loop. They exist only as records in [content/streets/palacio-viejo](../../../content/streets/palacio-viejo/): 18 lines, of which 7 are house styles. `src/dataStreets` connects them to the game. In the development build the debug menu has the place "Calle Sucre".

![Sucre by day, WebGPU](day.jpg)
![Palacio Viejo, Cruz Verde, night and rain, WebGPU](loop.jpg)
![The same on WebGL 2](webgl.jpg)

## Does it save work?

| | Code | Data |
| --- | --- | --- |
| Cruz Verde by hand (ENV_85) | 40 lines in 10 files | none |
| Bolognesi by hand (ENV_86) | 97 lines in 15 files | none |
| The connection, once | 178 lines in 3 new files, about 40 in 10 others | none |
| Sucre, the first street | the connection | 1 street, 1 row, 7 styles |
| Palacio Viejo and Cruz Verde | none of their own | 4 lines in 2 files |

The second step was meant to need data only. It did for these streets, but it uncovered two faults of a general kind, which were repaired once: a gentle bend split a front into two walls too narrow for any style (`flat` in a row), and a short piece of street behind a corner house had no front of its own.

From the records follow: houses, second fronts of corner houses, paving, kerbs, collisions, names, rain, lamps, people, rails with a view behind them, and drawing. An older rail goes by itself where a data street joins.

## What still needs code

- **Another district.** There is one pack. A second folder needs its import, a rule in `src/blocks.ts` for where it can be seen from, and room in the map of lamp light (`src/fixtureLight.ts`).
- **Joints.** A street joins by itself only to the streets of `src/bolivar`.
- **Windows.** The drawing places them, so single openings in the data do not show.
- **Slopes, stairs, bridges, landmarks.** The data can say them, but this connection is only tried on level ground.

## Sources

Lines follow OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0, extract in `references/expansion`). One point of Cruz Verde 2.5 m before its corner is left out, which moves the line 11 cm. **Invented:** all houses, widths, kerbs and heights. The ground is level at −0.61 m, like the end of the older streets.

## Cost

Three starts each, taking turns, against main before this card.

| | Before | With the three streets |
| --- | --- | --- |
| Start until the residents are there | 4.65 to 4.77 s | 4.72 to 4.83 s |
| Geometry of the scene | 253.0 MB | 255.8 MB |
| Code, compressed | 1,576 kB | 1,597 kB |
| Residents | 271 | 283 |

The map of lamp light grows by 0.5 MB. Frame time and phones were not measured.

## Checks

- `tests/gen_59.test.mjs` takes its places from the data: walked and ridden both ways, sidewalks, rails, walls without a gap, ground without a hole or step, houses on every front, one shower at each place, one line changes one house, mistakes named with file and place.
- With the new walls left out and the two old rails put back, the collisions of the older city are byte for byte those of before.
- From 72 views on the plaza, San Agustín, Bolívar, Villalba and Bolognesi the streets are not drawn. Three views from the raised camera at X −88 missed them. The rule now begins at X −72, and the views at X −75 had shown no difference.
- Older tests were changed where they expected the two rails, 271 residents, a map that ends at Z 140 or the old number of collision blocks.
- Full suite: 1,429 tests, 1,420 passed, 7 skipped, 2 failed. Both failures were limits of the tests: 12 more residents, and a map for the perimeter that ended at Z 140. With both extended, the whole suite passed on `main`: 1,422 passed, 7 skipped, none failed. The perimeter test now also covers the new streets.

Replay: `shots.mjs` for the pictures, `hook.mjs` in both folders and then `cost.mjs`. Both read builds in `qa-output/`.
