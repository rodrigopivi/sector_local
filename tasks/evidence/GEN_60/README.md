# GEN_60 — A sloping street from data

26 December 2026. Laptop, headless Chrome.

Calle Palacio Viejo goes on 149 m to the west and falls 14 m, at most about 11 in 100. In the development build the debug menu has the place "Bajada Palacio Viejo".

![Downhill, the rail, and back uphill, WebGPU](day.jpg)
![Doors on the slope, and the street's surroundings](doors.jpg)
![The same street on WebGL 2, also at night and in rain](webgl.jpg)

## Do data streets work on a slope?

Yes. The street is one changed line in `content/streets/palacio-viejo/streets.json`: nine points with their heights in place of one. Houses, doors, paving, kerbs, collisions, lamps, rain, six more people and the rail followed from it. Four things needed code, each once for every street:

| What | Where |
| --- | --- |
| The last lot of a bent side could be measured from the wrong end, by a rounding error. One corner of Cruz Verde lost its house. This was a fault of the package, not of slopes | `packages/world-builder/src/blocks.ts` |
| Heights jumped 1 to 3 cm inside a bend and where a level street meets the slope. They are blended now | `src/dataStreets/layout.ts` |
| The invented houses on the hillside keep clear of data streets | `src/marina/build.ts` |
| A place in the debug menu | `src/debug/index.ts` |

## Limits

- The street ends at a rail above La Marina. The avenue is closed further north, at Z 88, so they cannot meet yet.
- The steepest part is about 11 in 100. Sidewalks with steps, as on Moral and San Agustín, are not tried.
- The line follows OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0). **Invented:** heights, widths and all houses. The heights follow the hillside of ENV_87, which is an estimate too.
- Start time, memory, frame time and phones were not measured again.

## Checks

- Walked and ridden both ways, sidewalks free, rail holds, no gap in the walls, no house missing.
- Heights are compared every centimetre around each bend: no crease.
- The package gives its old results (`tools/modules/check.mjs`). The new test for the last lot fails with the old code.
- Collisions: of 1,737 blocks, 1,730 are unchanged. The old rail and six walls at that corner were replaced.
- 56 views from La Marina, the bridge, Moral and San Agustín, with and without the rule that hides the data streets: no difference.
- Full suite: 1,431 tests, 1,424 passed, 7 skipped, none failed.

`shots.mjs` makes the pictures of the street.
