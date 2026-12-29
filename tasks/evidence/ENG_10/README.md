# ENG_10 — Who owns what in a scene

25 December 2026. **Adopt.** Missions and residents of the plaza now give back everything they create, also when mounting fails or is cancelled. Nothing was gained in speed and nothing was lost.

## What changed

- `src/engine/scenes/mount.ts`, about 30 lines, is the only new part. `mount(build, parent)` runs one scene on the `SceneSession` of `gen-core` and returns the scene with its `dispose`. There is no second system beside it.
- The opening missions M01 and M02 (`opening.ts`, `cleanPlaza.ts`) and the four residents of the plaza (`visitor.ts`) use it. Their own flags and clean-up lists are gone.
- The shop encounter (`market.ts`, `src/generative/city/encounter.ts`) already used `SceneSession` well. It was tested and not changed.
- In `start.ts` only the line that mounts the campaign changed. The order of CORE_49 is the same: no frame and no timer was added, only promise steps.

## The life of a scene

| Step | Rule |
|---|---|
| Create | `build` registers the undo of each thing right after making it (`scope.defer`). Listeners get `scope.signal`. Shared files come through `scope.use` |
| Activate | At once when `build` is done. A failed scene is never handed out, and all of it is undone before the error arrives |
| Suspend | Belongs to the scene, because each one rests differently: residents have `leave` and `restore`, the walk has `suspend`. A resting scene keeps all it owns. No common form was made, because nothing needs one |
| Unload | `dispose`, as often as you like. Undone in reverse order, then shared files are released |
| Cancel | A parent's signal ends everything mounted under it, ready or still loading. It waits until the loading has let go |

## What the game creates

| Things | Owner | Given back |
|---|---|---|
| City, sky, lights, shadows, crowd, traffic, pigeons, player, controls, sound, frame loop, texts in two languages, canvas and window listeners in `start.ts`, `walk.ts`, `tour.ts`, `ambience.ts`, `lighting.ts` | The page | When the page goes. The city switcher gives each city its own page for this reason |
| Buffers of far streets, bodies of far people | `sectors.ts`, `pedestrians.ts` | While playing, by distance, as before |
| Workers: ground cutting, texture decoder | Their job queue and loader | When their work is done, as before |
| Preparation of streets and materials still running | The page | Never cancelled. Its results are always used |
| M01: ring, sign, panel, two people and their materials, second flock, rifle, obstacles, keys, light, attempt | The mission's `mount` | **New:** all of it, on every way out. Before, only after finishing M01 without a save, and its four listeners stayed even then |
| M02 preview: ring, sign, card, keys, light, attempt | The mission's `mount` | **New.** Before, never |
| Each resident: body, materials, motion files, seat, place in the crowd, obstacle | Their own `mount`, under the group | **New** when mounting fails late. Before, the materials and the lease on the motion files stayed |
| Shop encounter | `SceneSession` | As before |

**The city is not unloaded.** Nothing in normal play needs it: a player never leaves it, and the switcher drops the whole page.

## Mounted again and again

[mounts.mjs](mounts.mjs) mounts inside the running game, 20 times per case after 2 to warm up, and counts listeners, scene objects, lights, geometries and textures of `renderer.info`, copied materials, page elements, workers, crowd places, obstacles and mission state. WebGPU and WebGL 2 gave the same numbers. [All counts](mounts.json).

| Left after 20 times | Main | Now |
|---|---|---:|
| M01, shown | 80 listeners, 760 objects, 120 geometries, 40 materials, 340 elements | 0 |
| M01, left in the middle | the same with 920 objects, 220 geometries, 20 textures, 40 obstacles | 0 |
| M01, fails while mounting | 20 objects, 340 elements | 0 |
| M02, left in the middle | 40 listeners, 20 objects, 20 geometries, 140 elements | 0 |
| Residents, fail while mounting | 40 materials | 0 |
| Residents, all four, or cancelled | 0 | 0 |
| Shop: shown, failed, cancelled | 0 | 0 |

- Main had no way to end M01 or M02 from outside, so its first, second and fourth rows show what is missing, not a leak that players meet: the game mounts a mission once per page. The two failure rows are real faults.
- No case left lights, workers or mission state on the new code.
- An earlier version of the script could not see copied materials, because the crowd's materials have a read-only `clone`. It now also reports how many copies it saw, and the test checks that.

`tests/eng_10.test.mjs` repeats this with 5 rounds on both renderers, and mounts invented scenes and real residents in plain Node.

M01 was also played to the end in the browser with the script of [SL_22](../SL_22/live.mjs), keyboard, WebGPU: with a save it goes on to M02 as before. Without one, its panel and sign disappear and the player walks on.

## Speed

Laptop (Apple M4 Max, on its charger), Chrome headless, 1440 × 900 at twice the pixels, quality High. Main at `d4ef7ed` against this branch, five pairs in turns. Medians in milliseconds.

| Start | WebGPU main | now | WebGL 2 main | now |
|---|---:|---:|---:|---:|
| First control | 5,228 | 5,180 | 5,328 | 5,310 |
| Longest single task | 1,921 | 1,924 | 1,994 | 1,993 |
| Residents ready | 6,173 | 6,175 | 6,547 | 6,603 |

| Work per frame, median / p99 | WebGPU main | now | WebGL 2 main | now |
|---|---:|---:|---:|---:|
| Standing, plaza | 5.7 / 8.0 | 5.7 / 8.0 | 5.8 / 8.7 | 5.8 / 8.7 |
| Walking, plaza | 7.7 / 11.5 | 7.7 / 11.6 | 7.5 / 11.9 | 7.5 / 11.8 |
| Standing, Jerusalén | 5.4 / 6.8 | 5.4 / 6.9 | 5.5 / 8.5 | 5.5 / 8.3 |
| Walking, Jerusalén | 6.2 / 7.5 | 6.2 / 7.2 | 6.4 / 12.3 | 6.4 / 12.2 |
| Riding, plaza | 7.5 / 12.5 | 7.5 / 12.4 | 7.3 / 11.9 | 7.3 / 11.9 |

All differences are noise. Starts with `start.mjs` of [ENG_08](../ENG_08/start.mjs), which takes the two builds in turns ([WebGPU](start-webgpu.json), [WebGL 2](start-webgl.json)). Frames with `tools/engine/profile/frames.mjs`, 6 s per scene and run ([all](frames.json)).

## Tests

Full `npm test` at `55cbc80`, with main at `9d411d0` merged: 1,432 tests, 1,424 pass, 7 skipped, **1 fails**: `plaza viewpoints and approaches`, 33 different pictures of 35.

- The likely cause is the test, not this change. It starts photographing before the game has drawn anything. In copies of the test under load, 1 of 18 runs had two equal pictures, the first two views. With a wait for the residents it was 0 of 18. That is few failures, so it is a strong hint and no proof. Main itself was not run this way.
- The page of that test never walks, so it mounts neither the missions nor the residents of this card.
- The same test stops at that point, so its later checks did not run on the merged state. Before the merge it passed 3 of 3 alone on this branch.
- The full run before the merge (`64cf769`) also had one failure, the same test with its old limit of 10 s. QA_33 raised it.

The counts and timings above were taken before the merge. The game code of this card did not change after them, and `tests/eng_10.test.mjs` passed again on the merged state.

## For the next cards

- **ENG_12**: one `mount` per placement. To change one, mount the new one and then dispose the old. Tested with invented placements: add, replace, undo, remove, neighbours untouched.
- **GEN_22**: one `mount` per region, and a signal to cancel when the player turns back. Tested with two invented regions. A budget per frame is not part of this, and a loader that never ends holds up its own clean-up, so loaders need a time limit.
- A thing made later, after mounting, cannot be registered any more. Register one undo at the start that looks at what is there then, as M01 does for its two people.

## Not measured

- Phones.
- First visits, where the driver knows no shaders.
- Pictures were not compared one by one. No shape, material or light changed.
