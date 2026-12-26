# Streets from data

Each folder is one district for [world-builder](../../packages/world-builder/README.md). New streets and houses of the game are made here, not in code ([rule](../../AGENTS.md#streets-and-houses)). Today there is one: `palacio-viejo`, with Calle Sucre, Calle Palacio Viejo and Calle Cruz Verde.

| File | Holds |
| --- | --- |
| `pack.json` | Name, revision and seed. Another seed or generator number changes the houses |
| `streets.json` | `street` records |
| `houses.json` | `style`, `row`, `lot` and `house` records |

## Add a street

1. Take the line from the map extract in `references/expansion/osm.json` (© OpenStreetMap contributors, ODbL 1.0). Each point is x, z and height of the road in metres of the plaza.
2. Write a `street`: name, line, `road` and `walks` in metres, `widths` where they change, kerb, surfaces, `basis` (`photo`, `survey`, `map` or `guess`) and `source`. Mark every guess as such.
3. Use the same point, with the same height, in both streets where they meet.
4. Write one `row` with `"along":{"street":"…"}`, `"corners":true` and `"apart":true`, and the styles to choose from.
5. Run `node --test tests/gen_59.test.mjs`. It takes its places from the data: it walks and rides each street and looks for gaps, steps and missing houses. Mistakes in a record are named with file and place.
6. Update the pinned counts of residents and collisions in `tests/art_22`, `art_30` and `gen_02`, after checking that only the new street changed them.

Houses, doors, paving, kerbs, collisions, names, rain, lamps, people and closing rails follow. An older rail goes where a data street joins the streets of `src/bolivar`.

## Decide about one house

Add a `house` record with `of`, the ID of its lot, and any of `style`, `floors`, `height`, `wall` (a colour such as `"#dfa352"`) and `entry`, with its `basis`. No other house changes. The styles the game can draw are `pilaster`, `sillar`, `weathered`, `iron`, `hostel`, `timber` and `stucco`.

## What still needs code

- Another district, or a joint with a street outside `src/bolivar`: GEN_55.
- Single windows, shops and balconies, which the data can say but the game does not show: GEN_54.
- Sidewalks with steps: GEN_61.
- Bridges, the river and landmarks.
