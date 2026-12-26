# MOD_22 — The shop study and the street switches removed

25 December 2026, on base `6ef252f`. **The ordinary game is the same, and 158 files are 6,500 lines shorter.** Every place is now built in one way. An old link such as `?pilot=mercaderes`, `&night` or `?bolivar=off` opens the ordinary game.

## What went

| Commit | What |
|---|---|
| `3fac24ff` | First the tests: the ones about buildings now run on the open map, as the player sees it |
| `4e856c62` | The shop study `?pilot` and `&night`, with its packs, its recovery screen and what only it used |
| `99fa0a9e` | Repair: the helpers of `gen_43` and `gen_44` still loaded removed files, so these two tests and one line of `gen_51` failed on `4e856c62` |
| `341a1006` | Eighteen switches that closed streets or hid places. Three numbers that several streets share are in `src/corners.ts` |
| `9fc73dba` | A test of old links, the README, and the last sentences and names of the study. It also repairs `barriers`, which failed on `341a1006` |
| `8ace0975` | `tools/engine/profile/build.mjs` can build versions from before and after this card |

**To see the study again**, check out `6ef252f`, run `npm run dev` and open `?pilot=mercaderes`, `?pilot=mercaderes&night` or `?pilot=portales`.

## Is the game the same?

| | Result |
|---|---|
| 1,709 collision blocks, 24 rails, 36 pieces of furniture and the closures of Mercaderes | Same sums |
| Ground heights and rain clearance, 1.2 million points each | Same sums |
| 8 routes, 169 paths of people, 271 people after 60 s, two starting numbers | Same sums |
| Shapes in the running game, 514 objects | Same, except the fountain's water, which also differs between two starts of one build |
| Guided tour, 134 pictures | All equal, pixel for pixel |
| Five kinds of light, 64 pictures | All equal, pixel for pixel |
| Street pictures, 26 places, WebGPU | 13 equal. The other 13 show people, water or leaves that move |
| Street pictures, 26 places, WebGL 2 | 14 equal. The other 12 the same |
| Feet and seat of the test resident, 3,725 numbers | Same to the last digit |

Two runs of the old build differ in the same 13 and 12 street pictures.

| | Before | After |
|---|---:|---:|
| `src`, lines | 86,867 | 84,822 |
| `tests`, lines | 25,003 | 22,832 |
| `tools`, lines | 24,610 | 22,952 |
| `public` and `content`, lines | 9,434 | 8,831 |
| JavaScript in the measuring build, MB | 5.40 | 5.33 |

## Tests

Tests that only guarded a closed street or the study are gone. Ten tests about buildings had numbers from the closed map. They have new numbers with the reason beside each. None of the ten showed a fault in the game. The missing cases for `gen-core` went into `mod_05` before the study was removed.

On `8ace0975`: `npm test` 1,389 tests, 1,382 passed, 0 failed, 7 skipped. A first full run on the commit before it had 3 failures in `core_48` and `eng_10`: the measuring build used a removed name. Only that tool was wrong, not the game.

Phones were not measured. Loading time was not measured.

## Lost with `resolve.ts`

GEN_35 and GEN_37 may want these. The last commit that has them is `6ef252f`, in `src/generative/resolve.ts` and `src/generative/adapters/resident.ts`:

- placing an anchor in the city from its parent, its frame and the ground under it
- refusing a scenario made for another pack or revision
- refusing a scenario that changes a field it may not change, such as identity or place
- checking that every resource a record names exists and is of the right kind
- the finished scene: all records in a fixed order, with their numbers and seeds
- dressing a resident from a pack, with a second outfit if the first does not fit

The format of the packs, its checks and the tools `compile.mjs` and `check.mjs` stay.

## Old scripts of evidence

25 scripts in `tasks/evidence` load files of the study or ask for a removed switch. They were left as they are, because they are records, and need `6ef252f` or older. Only one could be wanted again: `DCC_26/repin.mjs` writes the pinned numbers of `dcc_26`, and sets old switches that no longer do anything.

## Looks dead, left alone

Only tests use these. None belonged to the study:

- `showShapes` in `src/engine/adapters/shapes.ts`
- `copyAt` in `src/houseParts.ts`
- `gradients` in `src/marina/plan.ts`
- `districtPaths` and `routePreview` in `src/sanFrancisco/route.ts`
- `src/cities/arequipa/pursuit.ts`, whole file

`src/residents/pilot.ts` has a misleading name now: the campaign and the plaza use it for every resident.
