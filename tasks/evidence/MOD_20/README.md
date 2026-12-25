# MOD_20 — Old code removed

24 December 2026, on base `bc1d0cd5`. This carries out the "Remove" table of [MOD_19](../MOD_19/README.md). The game looks and plays as before. Each step is one commit. Steps 2, 3, 5, 6, 7, 8, 10 and 11 revert alone without a conflict. Steps 1, 4 and 9 touch lines beside a later step: a few lines must be joined by hand, or the later step reverted first.

## What went

| Step | Commit | What |
|---|---|---|
| 1 | `de3d652` | Old outside of the Cathedral, `?cathedral=old`. Four tests now measure the Cathedral in the game |
| 2 | `9f7e39f` | Old Santa Catalina convent, `?convent=old` |
| 3 | `ebf5417` | Older drawing of the generated houses, `?kit=off`, `?balcony=old`, `?doors=old` |
| 4 | `c2d7b82` | The hidden northern houses, `?north=control` and `study`, key N, and four review tools. The game no longer builds them at the start |
| 5 | `0561d7d` | San Francisco portal study with its 1 MB model, `?portal`, `?portalAudit`, key O, and the older church |
| 6 | `94d393c` | The five-part story. The development menu keeps places, bicycle, god mode, figures and colliders |
| 7 | `f498edb` | Dawn study with the link "Estudio →", `&measure`, and `?calibration` |
| 8 | `0246361` | `?reflections=low`. WebGL 2 still uses the simple reflections by itself |
| 9 | `b4945b3` | Pushing the bicycle on foot |
| 10 | `b9a3627` | Six tools of the finished fountain and WebGL studies, and their tests. `check-leaf-texture.mjs` has its own copy of three small helpers |
| 11 | `919b427` | Names nothing uses. `noUnusedLocals` is on, so the compiler refuses new ones |

Saves of players are safe. No code reads, changes or deletes the key of the old story any more. The file with the campaign saves was not touched.

## Sizes

| | Before | After | Less |
|---|---|---|---|
| `src`, lines of code | 39,962 | 37,468 | 2,494 |
| `src`, bytes with data | 12,205,091 | 12,077,757 | 127,334 |
| `tools`, bytes | 1,324,576 | 1,125,486 | 199,090 |
| `tests`, bytes | 1,265,641 | 1,178,731 | 86,910 |
| Build, bytes | 33,677,478 | 32,503,807 | 1,173,671 |
| JavaScript in the build, bytes | 6,287,168 | 6,169,507 | 117,661 |

**The start did not get faster.** Median of five cold starts each, taking turns, 1280 × 720, high quality, on this Mac:

| | Before | After |
|---|---|---|
| WebGPU, city ready | 6,396 ms | 6,387 ms |
| WebGPU, people ready | 7,589 ms | 7,571 ms |
| WebGL 2, city ready | 7,104 ms | 7,074 ms |
| WebGL 2, people ready | 8,662 ms | 8,628 ms |

The differences are smaller than the spread between single starts.

## Pictures

[same.mjs](same.mjs) takes the same views from the base build and the new one, with people and birds hidden and the shader clock stopped. It then takes the base a second time, to show how much two runs of the same build differ. The number is the share of pixels that differ by more than 6 of 255.

| View | Before and after | Before, twice |
|---|---|---|
| Plaza and Cathedral, day and night, WebGPU and WebGL 2 (8 pairs) | 0.000% | 0.000% |
| Santa Catalina convent, WebGPU and WebGL 2 | 0.000% | 0.000% |
| San Francisco church, WebGPU | 0.045% | 0.048% |
| San Francisco church, WebGL 2 | 0.078% | 0.079% |
| Calle San Francisco with the generated houses, WebGPU | 0.088% | 0.062% |
| The same, WebGL 2 | 0.015% | 0.015% |
| Calle Santa Catalina, WebGPU | 0.004% | 0.004% |
| The same, WebGL 2 | 0.047% | 0.048% |

What still differs in the streets is a few far people who arrive after the others are hidden. The base differs from itself by about as much.

The list of all objects in the scene differs only as planned: the six hidden meshes of the old northern houses are gone, and the eight visible ones have new names with the same number of points. The buffers of the street and building builders were also compared by checksum: no difference.

| | Before | After |
|---|---|---|
| Cathedral, night, WebGL 2 | ![](cathedral-night-webgl2-before.jpg) | ![](cathedral-night-webgl2-after.jpg) |
| San Francisco, WebGPU | ![](san-francisco-webgpu-before.jpg) | ![](san-francisco-webgpu-after.jpg) |
| Convent, WebGPU | ![](convent-webgpu-before.jpg) | ![](convent-webgpu-after.jpg) |
| Generated houses, WebGL 2 | ![](north-street-webgl2-before.jpg) | ![](north-street-webgl2-after.jpg) |

## Tests

| What | Result |
|---|---|
| Type check, with `noUnusedLocals` | passes |
| All tests without a browser, 171 files | 1,227 of 1,234 pass, 7 skipped, 0 fail |
| All tests with a browser, 10 files, two at a time | 50 of 52 pass |

The two that failed in that run:

- **`gen_34`**: known, CORE_42. It also failed on the base in the same place (0.137 against 1.113 on the base, 0.101 against 1.150 here). It is still open.
- **`plaza`, "return frame 25" or "35"**: this was ours, and it is fixed. It passed on the base every time (5 of 5) and failed on the branch every time. Step 6 passed 3 of 3 and step 7 failed 3 of 3. The city was drawn the same. The difference was 34 pixels, by 1 of 255, at the edge of the focus ring of the slider "Vista". The link "Estudio →" beside the panel had changed how Chrome repaints the panel. With only a plain copy of the link back in the page, the test passed again. One rule in `src/style.css`, now part of step 7, puts the slider on its own layer. After it the test passed 5 of 5. The test was not changed.

The other browser tests and the full run without a browser were made just before this rule and one changed comment in `check-leaf-texture.mjs`. After them the build, `plaza`, `mod_20` and `leaf-texture` ran again and pass.

**The full run on `e621d3e`**, everything together: 1,287 of 1,295 pass, 7 skipped, 1 failed. `gen_34` and `plaza` passed. The failure was `debug`, "player moves": the player went less than 20 cm in half a second of W. Alone it failed twice more in the next four runs, while the measurements of ENG_01 were ending on the same machine. After that it passed 13 of 13, five of them with every processor core kept busy. The version before passed 21 of 21. Eight walks of each version, in turns, went equally far: 0.92 to 0.97 m here, 0.78 to 0.97 m before. **The cause of the three failures is not known.** No changed line touches walking. Watch this test.

Tests that changed what they look at:

- `architecture`, `facades`, `streetJoins` and `dcc_27` measure the Cathedral in the game. The tolerances of `architecture` are the same. `facades` has a limit for the new pads and two more checks of lower heights.
- `dcc_14`, `dcc_15`, `dcc_20` and `dcc_26` compared old and new in one run. They now compare with numbers recorded from the base, or with the parts the houses use.
- `gen_02` is fixed to the church in the game: 628 colliders. The older church had 629, one of them for an invented arch.
- `shell` opens the game instead of the material test scene. It checks sky, cobbles and walk, each as the mean of 24 × 24 pixels, with the same limit of 12 between renderers. It now accepts `blob:` addresses, which are the page's own memory.
- `debug` and `pedestrians` use fixed places instead of the start points of the old story.
- New: `mod_20` checks that the removed files and switches are gone and that the 18 place switches and the others in the "Keep" table still answer.

## What stayed, and why

| What | Why |
|---|---|
| `fluted`, `capA`, `capB` in `src/northPilot/doorway.json`, about 15 KB | `tools/blender/kit/build.mjs` checks this file against its Blender recipe. Both are outside this card |
| `fronts` and `Front` in `src/casaMoral/site.ts` | `tests/dcc_22` uses them. The MOD_01 list missed it, because the test takes them by name from the loaded file |
| `outline` and `fronts` in `src/sanAgustin/place.ts` | `tests/dcc_21` uses them, in the same way. `doors` went |

## Proposals

- Remove the three unused doorway parts together with their recipe in `assets-source/blender/architecture/kit/doorway.py`.
- `assets-source/blender/architecture/sanFrancisco/portal.py` is the recipe of the removed portal. Keep it as a source or remove it.
- `tools/startup-budget.mjs` still has a step for the link "Estudio →". It finds no link and skips it.
- `tools/check-scenery.mjs` has no caller any more. It is a tool to run by hand and its page in ART_03 names it.
- `src/style.css` still has rules for buttons inside `nav`. Only the panel of the dawn study had such buttons.

## Limits

The lettering of the panel "Vista" differs from the base at the edges of some letters since the link beside it is gone. About 600 pixels differ, by at most 8 of 255. The words, sizes and places are the same.

One Mac, headless Chrome. No phone was used. Sound was not listened to: no sound code or file changed.
