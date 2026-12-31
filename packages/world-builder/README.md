# world-builder

Streets, blocks and houses from definitions, as plain arrays of numbers. It draws nothing and knows no city. It needs only the package `gen-core`. Node 22 is tested.

## A town from JSON

```js
import {readPack} from 'gen-core'
import {buildWorld,worldKinds} from 'world-builder'
const {pack,diagnostics}=readPack(head,{'streets.json':streets,'houses.json':houses},worldKinds)
const {world}=buildWorld(pack)
```

[example/](example) has a small invented town: `node node_modules/world-builder/example/town.mjs [SEED]`.

| Record | Says |
|---|---|
| `street` | Name, line with heights, widths, surfaces, stairs |
| `style` | A family of houses |
| `row` | How lots are cut and which styles they take: for all blocks, or `along` an open street: `{"street":"mill"}`, or only one `part` or `side` of it |
| `site` | A landmark, a way in or a known building that no generated lot may touch |
| `lot` | One lot where the author wants it |
| `house` | Decisions about the house on one lot |

- `basis` says whether something comes from a photo, a survey, a map or a guess.
- `world` has the lots and houses, `anchors` (doors, with a place to stand before them), `conflicts`, `empty` lots, `gaps` (pieces of front without a lot, and why), and shapes for each square sector.
- **Lots are named by their place**, such as `mill/0/left/7505`: street, part, side, and millimetres from the left end as seen from the street. Another seed keeps them. Moving a street or changing the wanted width renames them, and a `house` record for a lot that is gone is refused.
- Either everything is built or nothing. A mistake names its file and place.

## Units and axes

| | |
|---|---|
| Length | Metres |
| Axes | +X east, +Y up, −Z north |
| Yaw | Radians around +Y. 0 looks to −Z and growing yaw turns to the left |
| Left and right | Seen in the direction of a street's line |
| Height | Metres above the datum of the world. The author chooses its zero and keeps it for the whole world |
| Triangles | Counter-clockwise seen from outside |
| Finished points | On a grid of 1/1024 m |

**Why a grid.** Shapes are stored in 32-bit numbers around an origin. On this grid those numbers are exact up to 8 km from the origin, so two sectors meet in the very same point and no line of sky shows between them.

**Several floors.** A bridge lies above a river bank. `floorsAt(floors,x,z)` gives all of them, and `standAt` the one somebody at a given height stands on.

## Ground and maps

```ts
import {plane,readGeoJson,terrain} from 'world-builder'
const on=plane({longitude:12.5,latitude:41.9})
const lines=readGeoJson(text,on,{name:'My survey',licence:'own work',basis:'survey'})
const ground=terrain(grid)
ground(12,-30)   // {y, slope, error, filled}, or undefined where nothing is known
```

- Every line and grid carries its source, licence and basis: survey, map or guess.
- A missing height is `undefined`, never zero. `fillGaps` makes heights up only when asked, within a distance, and marks them.
- Readers take text you already have: GeoJSON, and grids in the Esri ASCII format. They load nothing.

## Streets

`buildStreets(streets)` takes lines with widths and gives floors, kerbs and steps, walking paths, the edges where lots begin, and crossings.

- **Streets meet where they share a point of their lines, height included.** A bridge that passes above shares none, so nobody walks onto it.
- Sidewalks come down to the road at crossings and stairs. Corners join them.
- `widths` changes the road and sidewalks along the line: `[{"at":20,"road":6,"walks":[2,1.5]},{"at":55,"road":4.2,"walks":[1,2.2]}]`. Between two places they change evenly. A side keeps or lacks its sidewalk for the whole street.
- Stairs take the whole width of a street. `reachable` finds what one can get to, also without stairs, above a width or below a slope.
- Refused, with the place: streets that meet at less than 15°, parts too short for their crossings, stairs in a bend or in a crossing.

## Blocks and lots

`formBlocks(plan)` finds every area closed in by streets. `cutLots(block,{reserved,set})` puts lots along its sides.

- Landmarks, ways in and known buildings are `reserved`: no generated lot touches them.
- A lot an author has `set` comes before the generated ones. One that leaves the block or takes ground from something else is refused, with its place, source and rival.
- Known things that disagree with each other or with a street are listed as `conflicts`. Nothing is cut to fit.
- Two neighbours share the direction of their border, also in a bend. A corner lot runs along the other street.
- A row `along` an open street ends where its crossing begins. With `"corners":true` it reaches the corner, as the lots of a block do.
- A bend splits a front into walls, and a style needs one wide enough. `"flat":0.15` in a row makes a front straight that strays less than 15 cm.
- Check `gaps` after a change. A lot that fits nowhere is left out and named there. Ground of a landmark is not listed.
- A corner belongs to the side that comes first. Change the order of `sides` to change it.

## Houses

A `Style` is data: storeys, sizes of doors, windows and shop windows, walls. `designHouse` picks from the styles and gives a plan of openings. `placeHouse` puts it on a lot.

- **A rule changes only what it names.** An author can set the style, storeys, height, wall, door and each opening by its ID (`wall/storey/bay`), or put a `model` such as a landmark in its place. All other choices stay the same.
- **Neighbours.** With `"apart":true` in a `row`, two houses side by side on one side of a street differ in style, or in wall if only one style fits. What an author decides about a house stays and never changes the next one, so an author can still put two equal houses together. Around a corner nothing is compared.
- **Floors are level on a falling street.** The main door decides the height. Windows the ground would cover, and doors with too high a step, are left out and listed in `dropped`.
- An opening with a `name`, for a mission or a person, is never left out silently: the house is refused instead.
- `solid` is the closed outline that blocks the way. `doors` have a place on the sidewalk to walk in from.

## Shapes

`sculptor(origin)` collects flat pieces from `shapeStreets` and `shapeHouse`. `finish()` gives one mesh for each material: positions in 32 bits relative to the origin, normals in four bytes, corners shared within a piece, and `parts` that say which triangles belong to which house or street.

The caller owns the arrays. `postMessage(shapes,buffersOf(shapes))` moves them to another thread without a copy. Materials are only names. The package draws nothing.

## Versions

`MAJOR.MINOR.PATCH`. **The same input gives the same result** until the first number changes. Before 1.0.0 the second number does that work, so 0.2.0 may break what 0.1.0 did. [CHANGELOG.md](CHANGELOG.md) names every such change.

- **Worlds.** The same files give the same lots, houses, doors and shapes, in any order of the records.
- **`generator`** in the head of a pack is part of every choice. Another number draws the town anew, so leave it alone in a town that is in use.
- **Names of lots, houses, openings and floors** stay, because saved games and decisions of authors point to them.
- **A pack that was accepted** stays accepted. `code` and `at` of a mistake stay. Its text may change.
- **Public** is only what `world-builder` itself exports.

## Origin and licence

Written for this project by its owner, with AI assistants. No code was copied from elsewhere, as far as the records show. It holds no map data.

The [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) of its repository covers it: noncommercial use only, and its notice stays with every copy. The package is not published to npm.

A source file `src/NAME.ts` becomes `dist/NAME.js` and `dist/NAME.d.ts`.

| Source | What it holds | Known methods |
|---|---|---|
| `src/index.ts` | What is public | |
| `src/units.ts`, `src/frames.ts`, `src/line.ts`, `src/floors.ts`, `src/sectors.ts` | Units, places, street lines, floors, sectors | |
| `src/terrain.ts`, `src/maps.ts` | Ground and map readers | Series for the length of a degree on the WGS 84 ellipsoid |
| `src/streets.ts` | Streets, crossings, stairs, paths | |
| `src/areas.ts` | Areas and their overlap | Clipping after Sutherland and Hodgman (1974) |
| `src/blocks.ts` | Blocks and lots | |
| `src/houses.ts`, `src/frontage.ts` | Openings, and houses on falling streets | |
| `src/shapes.ts` | Finished shapes | Normals after Newell |
| `src/world.ts` | A world from records | |
| `example/` | Invented content | |
