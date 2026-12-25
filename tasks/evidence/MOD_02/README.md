# MOD_02 — The public interfaces and the common format

**Later:** MOD_15 deleted the sketch. `packages/gen-core` and `packages/world-builder` replace it.

24 December 2026. A design with a small working proof. No game file moved. The proof is in `tools/modules/sketch/`: `core.ts`, `world.ts`, `game.ts` and the invented street `hill-street.json`. It is not a library yet. MOD_04 to MOD_15 build the real ones and then delete it.

![One JSON, two seeds: an invented street of boxes](street.jpg)

## One format for everything

A pack is a head and a list of records. Every record has a `kind` and an `id`. A street, a lot, a resident, a dialogue and a mission are all records, and can lie in as many files as we like.

```json
{"kind": "street", "id": "hill", "line": [[0, 0, 0], [0, -30, -1.5]], "road": 6, "walks": [1.6, 1.8], "surface": "cobbles"}
{"kind": "row", "id": "hill.west", "street": "hill", "side": "left", "from": 3, "to": 29, "widths": [6, 9], "heights": [4, 7.5], "depth": 9, "styles": ["stone", "plaster"]}
{"kind": "lot", "id": "bakery", "of": "hill.west/2", "style": "plaster", "door": 0.5, "basis": "guess"}
{"kind": "resident", "id": "baker", "at": "hill.west/2/door", "family": "adult"}
```

- **The rules choose, the author pins.** A row fills itself with houses from a seed. A `lot` record fixes what we know about one house and leaves the rest. Its neighbours do not change.
- **Generated things have names too.** `hill.west/2/door` is a place a resident or a mission can use.
- **Each pin says how we know it:** photo, survey or guess, with its source.
- **JSON never holds shapes.** A model is an `asset` record with its file, licence and author. The file is compact and binary. Today the Cathedral, San Francisco, Santa Catalina and the house parts are JSON inside the main code, which is 2.9 MB.
- **Special behaviour stays in code.** A mission may name a `behaviour`, such as a flock of pigeons, with settings. The JSON says when it starts and what counts as done.

GEN_54 (houses) and GEN_55 (streets) use this format and make no schemas of their own.

## Who does what

| | `gen-core` | `world-builder` | The game |
|---|---|---|---|
| Knows | IDs, seeds, records, references, layers, loading and release, stages of a story | Streets, rows, lots, frames, surfaces, shapes | Arequipa, Three.js, input, sound, saves, characters, missions |
| Gives | A checked pack or a list of mistakes | Arrays of numbers and names | The picture |
| May import | Nothing | `gen-core` | Both |

Neither library may use Three.js, the page, `location`, a clock, `Math.random`, the network or anything of Arequipa. MOD_03 adds the check. The core knows no kind by itself: each module registers its kinds with their fields and references.

## Rules

| Subject | Decision |
|---|---|
| Units and axes | Metres. +X east, +Y up, −Z north. Yaw in radians, 0 looks to −Z. The same as today |
| Left and right | Seen in the direction of the street's line |
| Triangles | Counter-clockwise seen from outside. Blender's Z-up is turned once, by the export |
| Far from zero | Shapes are stored around an `origin`, so that 32-bit numbers stay exact |
| Heights | Each surface is its own floor with its own name. Several may lie over one place: bridge, stairs, river bank |
| Result of a build | Shapes with a name and a material key, blocks for collision, floors, places, and what each lot became |
| Who owns the arrays | The caller. The builder makes them new and keeps none. They may be moved to or from a worker. The last live copy of collision never leaves the main thread (ENG_02) |
| Mistakes in content | Nothing is thrown. All mistakes come back together with file, place and reason, and nothing is built |
| Mistakes in code | Thrown at once |
| Seeds | As in GEN_04. Each lot has its own stream, so no edit moves another. The order of records does not matter |
| `revision` | Counts edits. Never changes a choice |
| `generator` | Version of the choosing rules. A new one may change results, and the author decides when |
| Format | `world-pack/2`. A new number when old files would be read differently. Each library also has its own version number |
| Unknown fields and kinds | Refused, so that a typing mistake is noticed |
| Files of a pack | Paths beside the pack only. No web addresses, no code, no expressions |

**The text `aqp-stream/1` stays in the seeds.** It is part of every result, and another name would redraw houses and shops. The library takes the text as a setting and the game passes this one.

## Proof

`node --test tests/mod_02.test.mjs`: 9 passed, 0 failed.

- The shop study of the game (`content/pilot/index.json`, format 1) becomes a pack of format 2 with every record, reference and seed. This tests that it fits. The real converter, with the strict rules of each kind, belongs to MOD_05.
- The invented street: a slope, a bend, two rows of houses, a pinned bakery, a baker at its door and a mission of three stages. Shapes look outwards, doors stand on the sidewalk, the same pack gives the same bytes.
- The arrays move to another thread without a copy.
- Three mistakes in two files come back together.

The street is boxes: no windows, no kerb faces, no crossings, no terrain. It proves the interface, not the builder. Type check of the sketch: no error in its files. The full suite was not run again, because no file of the game changed.

## Still open

| Question | Decide in |
|---|---|
| Two mission runners exist: four fixed steps in the shop study, and stages with retries, effects and access in the campaign. The core should take the second and drop the first. Does the campaign file change, or only its reader? | MOD_07 |
| Compact files for models: our own binary or glTF | MOD_14 with ENG_07 |
| 16-bit normals and other small number formats. The sketch uses plain 32-bit ones | MOD_14 |
| How a crossing joins streets of different heights and widths | MOD_11 |
| May a lot be split, joined or moved by hand? The sketch can only pin what is on it | MOD_12 |
| Changing the width of one lot moves those after it. Fixed cuts would avoid that | MOD_12 |
| Layers: family, author and scenario exist in `resolve.ts` and are not in the sketch. They stay as they are | MOD_05 |
| The names `gen-core` and `world-builder`, and the licence | MOD_18, Rodrigo |
