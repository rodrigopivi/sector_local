# MOD_15 — An invented town from JSON

24 December 2026. `packages/world-builder` builds a small town from three JSON files: a falling street, a crossing, a lane with stairs, two families of houses, a protected lot for a windmill and an inn the author placed.

| | |
|---|---|
| ![Seed 7](seed-7.jpg) | ![Seed 8](seed-8.jpg) |
| Seed 7 | Seed 8: the same streets and lots, other houses |

![One decision](one-decision.jpg)

One record more: the middle house on the left is blue and has two floors. Nothing else changed.

The white cylinder stands for the windmill. The library only keeps its lot free.

## Checks

`tests/mod_15.test.mjs`, 6 tests:

- **Clean project.** `gen-core` and `world-builder`, each from one packed file, build the town in an empty folder with the same bytes as here. Nothing else is installed, and any use of the network or a page would throw.
- **Seed.** The same files give the same bytes in any order. A new revision changes nothing. Another seed keeps every lot and changes more than ten houses.
- **One decision** changes one house. All other houses, lots and doors stay equal.
- **Protected lot.** No lot touches it, and no two lots touch each other.
- **Mistakes** name file and place. Ten wrong towns were tried, and none was half built.

## What moved

- `readPack` is now in `gen-core`. It is the sketch of MOD_02, with the checks of `checkShape` for each field.
- **The sketch of MOD_02 and its test are deleted.** Residents and missions in its street were records of the game. `readPack` takes such kinds from outside, and a mission runs in the example of `gen-core`.
- `tools/modules/pack.mjs` can pack a library that uses another one.

## Limits

- The town is plain: flat colours, flat roofs, no lamps, trees or rain. Style comes from the game.
- Lots are named by their place in millimetres. Moving a street renames them, and decisions about a lot that is gone are refused.
- The game does not use this yet. GEN_54 and GEN_55 are the cards for that.

Own work. No data, photo, character or story of Arequipa.
