# MOD_23 — Last names and leftovers

25 December 2026, on base `52cd7733`. **The leftovers of [MOD_22](../MOD_22/README.md) are gone or have a reason to stay. The game behaves as before.**

| | Now |
|---|---|
| `src/residents/pilot.ts` | Is `src/residents/resident.ts`. Its text did not change. The helpers of `gen_43` and `gen_44` use the new name |
| `gradients` | Removed. `env_87` works out the same slopes from the level of the streets |
| `districtPaths` | Removed. The test walks `parkCircuit`, from which it was made |
| `routePreview` | Removed. It was a second name of `buildDistrict`, which three tests now use |
| `copyAt` | Stays. Tests of the house parts have no other way to read what the graphics chip is given |
| `showShapes` | Stays. It is the way of `world-builder` into Three.js (MOD_14), and its test shows that the shapes fit. The game does not use it yet |
| `src/cities/arequipa/pursuit.ts` | Stays for SL_07 |
| `DCC_26/repin.mjs` | Prints the numbers that `gen_02` pins, from the game of today. They are the pinned ones. It no longer writes `GEN_02/reference.json`, which holds the older map |

## Proof

- `tsc` is clean.
- `npm test` on `f13b0fc3`: 1,392 tests, 1,385 passed, 0 failed, 7 skipped as always.
- The built game started once on WebGPU and once on WebGL 2, with `?play` and with `?campaign=opening`. People and the actors of the campaign arrived, without an error.

## Two tests that failed by chance

The full runs brought up two tests that depend on the moment. Neither fault is in the game or in this card.

**The draws of a ride** (`riding.integration`, "ride a parked bicycle with the keyboard"). Riding may cost at most 40 draws more than walking. The test compared one single frame of each, the last one. Since CORE_46 the far shadow layers are drawn only in every second and fourth frame, so a frame has about 220 draws or about 366, whatever the player does. CORE_48 and CORE_52 have no part in it.

Four sets of five rounds, twice for each version, WebGPU:

| | Shadow layers per frame | Last frame, riding minus walking | Sets over 40 | Mean of all frames |
|---|---|---|---:|---|
| Before CORE_46 (`28f493c1`) | always 3 | 0.5 to 5 | 0 of 8 | -2.4 to -0.6 |
| Main (`c8971c89`) | 1 or 2 | -136.5 to 93.5 | 2 of 8 | -0.7 to 1.1 |

In two runs of the test itself on main, 2 of 4 sets were over as well. The test fails only after three such sets in a row. Drawn at random from the recorded frames, one set in five is over, and about one run in 125 fails.

The test now takes the mean of all frames, as it does for time. The limit is still 40. In three runs it measured 0.7 to 3.5. With 60 small objects added to the ride it measures 60 to 62 and fails on both.

**Old links** (`mod_22`). It compared two starts of the game while the plaza residents were still arriving and passers-by were getting their bodies. It leaves the arriving residents out now, and allows a difference of three passers-by. Six repeats passed.

## Not covered

Old scripts in `tasks/evidence` that name `pilot.ts` or `districtPaths`, such as `GEN_07`, `GEN_42/study.mjs`, `GEN_44/capture.mjs` and `QA_21/plan.mjs`, were left as records. Phones were not measured.
