# Streets from data

Each folder is one district for [world-builder](../../packages/world-builder/README.md). New streets and houses of the game are made here, not in code ([rule](../../AGENTS.md#streets-and-houses)). Today there are two: `palacio-viejo`, with Calle Sucre, Calle Palacio Viejo and Calle Cruz Verde, and `santa-marta`, with Calle Santa Marta east of Jerusalén. The game reads every folder by itself. Streets that meet belong in one folder, and an ID of a street or place is used only once in all of them.

| File | Holds |
| --- | --- |
| `pack.json` | Name, revision and seed. Another seed or generator number changes the houses |
| `streets.json` | `street` records |
| `houses.json` | `style`, `row`, `lot` and `house` records |
| `game.json` | `view` and `place` records, which only the game uses |

## Add a street

1. Take the line from the map extract in `references/expansion/osm.json` (© OpenStreetMap contributors, ODbL 1.0). Each point is x, z and height of the road in metres of the plaza.
2. Write a `street`: name, line, `road` and `walks` in metres, `widths` where they change, kerb, surfaces, `basis` (`photo`, `survey`, `map` or `guess`) and `source`. Mark every guess as such.
3. Use the same point, with the same height, in both streets where they meet.
4. Write one `row` with `"along":{"street":"…"}`, `"corners":true` and `"apart":true`, and the styles to choose from.
5. Write at least one `view`: `box` holds x and z of two opposite corners of the ground from which the streets can be seen. From elsewhere they are not drawn. Think of long straight lines of sight.
6. Write a `place` for the debug menu if you like: `label`, `x`, `z`, `yaw` (0 looks to −z, 1.57 to −x) and `note`.
7. Run `node --test tests/gen_59.test.mjs`. It takes its places from the data: it walks and rides each street and looks for gaps, steps and missing houses. Mistakes in a record are named with file and place.
8. Update the pinned counts of residents and collisions in `tests/art_22`, `art_30` and `gen_02`, after checking that only the new street changed them.

Houses, doors, paving, kerbs, collisions, names, rain, lamps, people and closing rails follow.

## Join an older street

Begin the line at the rail, at most 2 m from it. The rail, the plain fronts and the ground behind it then go by themselves. All of them are listed in `src/rails.ts`. Make `road` plus `walks` as wide as the rail, and set the widths so that the kerbs meet. Height of road and kerb go over from the older street within 8 m.

[GEN_55](../../tasks/evidence/GEN_55/README.md) tried ten more rails with streets that were removed again. Ready to join: Santo Domingo, San Juan de Dios, Melgar, Ayacucho, Jerusalén north, Tejada and Santa Catalina north. Not ready:

- **San José:** the cars of Calle Moral leave through an archway there. Their route has to go on first.
- **La Merced and Álvarez Thomas:** older fronts of `src/streets.ts` stand past the rail. ENV_67 and ENV_68 take them away.
- **Rails by the river, the oval and the bridges, and those without an ID:** not tried.

## Decide about one house

Add a `house` record with `of`, the ID of its lot, and any of `style`, `floors`, `height`, `wall` (a colour such as `"#dfa352"`) and `entry`, with its `basis`. No other house changes. The styles the game can draw are `pilaster`, `sillar`, `weathered`, `iron`, `hostel`, `timber` and `stucco`.

## What still needs code

- Single windows, shops and balconies, which the data can say but the game does not show: GEN_54.
- Sidewalks with steps: GEN_61.
- Bridges, the river and landmarks.
