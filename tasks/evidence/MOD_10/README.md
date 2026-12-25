# MOD_10 — Ground and map readers

24 December 2026. Two parts of `packages/world-builder`, apart from each other: `maps.ts` turns the text of a map into lines and grids in world metres, and `terrain.ts` samples a grid of heights, whatever it came from.

- **Source, licence and basis travel with the data.** So does the likely error, or `null` when nobody knows it.
- **Missing stays missing.** Outside the grid and beside an unknown height the answer is `undefined`. `fillGaps` fills only on request, only within a distance, and marks what it made up.
- **Readers load nothing** and check their input. GeoJSON (lines, outer rings) and Esri ASCII grids. Holes of buildings and points are left out.

## Checks

`tests/mod_10.test.mjs`, 8 tests with an invented valley:

- A slope comes back exactly, with its direction.
- Lengths of a degree at 0° and 45° agree with the published ones within 1 m.
- Against the control of the game: 200 places through the map frame of GEO_02, within 0.001 mm with its own numbers for a degree and within 25 cm with the worked-out ones; 2,000 places on the ground of GEO_04, the same.

## Limits

- The flat map suits a town. Beyond about 10 km the bend of the earth shows.
- The game does not use this yet. Its own ground is a guess (GEO_04), so agreeing with it says nothing about the real slopes of the city.
- An Esri grid must already be in metres.

Own work. The test reads two control files of the game. The package holds none of their data.
