# CORE_48 — Write less shader text at the start

25 December 2026. **Adopted. The first moment the player can walk comes 1.1 s sooner: 5.2 → 4.1 s on WebGPU, 5.4 → 4.3 s on WebGL 2. Writing shader text takes 0.7 s instead of 2.2.**

## What cost the time

[texts.mjs](texts.mjs) lists every shader text that Three r180 writes until the residents are there, and [inside.mjs](inside.mjs) shows where the time goes.

| | WebGPU before | After | WebGL 2 before | After |
|---|---:|---:|---:|---:|
| Texts written | 488 | 176 | 488 | 176 |
| Time | 2,180 ms | 679 ms | 2,326 ms | 688 ms |
| Before the player can walk | 1,613 ms | 550 ms | 2,059 ms | 625 ms |

The materials themselves were not the problem. There are only 85 different texts.

- **The same text again.** Three puts the transforms of an instanced mesh into the nodes of its material, so each mesh gets a text of its own. The street barriers have one material and wrote it 24 times, 277 ms.
- **Slow bookkeeping.** For every small step Three searches whole lists and runs patterns over names of types.

## Change

`src/shaderText.ts`, 132 lines, changes Three from outside. No material was changed or joined.

1. The lists became sets, and answers about names of types are remembered.
2. `shareInstances` puts the transforms of still instanced meshes into their shapes as attributes. One text then serves all meshes of a material: 165 meshes, 34 texts. It replaces `shareInstancePrograms`, which filled every mesh up to 1,001 transforms on WebGL 2.
3. Three compared the version of each attribute with its id, so it listed the attributes of every drawn object anew in every frame. Now it does so only after a change.
4. Three overlooks a change of the light of the sky for all but the first object of a text. Now it does not.

Moving instances (pigeons, shadows of people, ripples, wheels) stay as they were.

## Pictures

The first comparison found a real fault: palms and lamps kept the light of before when the time of day changed. That is point 4. **The game already had this fault**: the wall of the fountain's basin kept its warm daylight at night. [Before and after](fountain.jpg).

To see sharing alone, the old version got point 4 as well and was compared with the new one:

- **WebGL 2:** 45 of 45 pictures are identical (three places, five kinds of light and weather, three qualities).
- **WebGPU:** 18 of 134 of the tour are identical. The others differ in single points at edges, at most 4,629 of 921,600 (0.5 %) in one picture. The largest difference of a point is 185 of 255. The transforms reach the chip another way there, and it rounds differently.

## Time

Laptop (Apple M4 Max), Chrome 159 headless, 1440 × 900 at twice the pixels, High, old and new in turns.

Ten starts each, in three series of 4, 4 and 2. Median of each series in ms, before → after:

| | WebGPU | WebGL 2 |
|---|---|---|
| The player can walk | 5,256, 5,215, 5,373 → 4,123, 4,135, 4,121 | 5,275, 5,593, 5,268 → 4,132, 4,377, 4,167 |
| Residents ready | 6,093, 6,110, 6,198 → 4,750, 4,762, 4,757 | 6,365, 6,771, 6,364 → 4,901, 5,216, 4,947 |
| Slowest start until the player can walk | 5,434 → 4,207 | 9,124 → 6,679 |

The slow starts on WebGL 2 are the driver translating shaders it did not have in its store.

Work per frame, medians of each round, before → after:

| | WebGPU | WebGL 2 |
|---|---|---|
| Standing, plaza | 4.2, 4, 3.9, 3.9 → 4.6, 3.9, 3.6, 3.3 | 4, 3.8, 3.8, 3.7 → 3.5, 3.9, 3.7, 3.6 |
| Walking, plaza | 5.7, 5.6, 5.3, 5.4 → 8.5, 5.2, 4.9, 4.9 | 8.6, 5.6, 5.4, 5.4 → 5.7, 5.4, 4.9, 4.6 |
| Standing, Jerusalén | 4.4, 3.6, 3.3, 3.5 → 7.9, 3.6, 3.4, 3.4 | 4.3, 3.5, 3.6, 3.6 → 4.3, 3.6, 3.4, 3.3 |
| Walking, Jerusalén | 5.5, 4.2, 3.9, 4.1 → 7.1, 4.4, 4, 4 | 5, 4.1, 4, 4 → 4.6, 4.4, 3.9, 3.9 |
| Riding, plaza | 8.6, 5.7, 5.1, 5.1 → 7.3, 5.1, 4.7, 4.7 | 8.7, 5.4, 5.1, 5.1 → 5.8, 5.1, 4.6, 4.7 |

Other work ran beside the first round, which shows in both versions, so it says nothing. In the other three, walking and riding in the plaza take 0.2 to 0.8 ms less, mostly 0.4 to 0.5. In Jerusalén there is no clear change.

Everything: [results.json](results.json).

## Tests

`tests/core_48.test.mjs`: the answers of Three before and after are equal; in the running game each material of shared instances has one text, no attributes are listed twice, and a change of the sky reaches every object, on both renderers. `tests/firstView.test.mjs` now tests `shareInstances`.

At `b4a573d`: 1,390 unit tests pass, 7 skipped, 0 failed; 67 of 68 browser tests pass. The one failure is the standstill described above. After its repair and after merging GEN_56 and ANIM_12, all unit tests and the browser tests named in the card ran again.

`tests/gen_34.test.mjs` failed in two full runs of the day because a walk of 0.7 s by the clock may not exceed 2.5 m. Measured in the page, 44 walks of that test went at the same 2.2 m/s: on a busy machine the key was only let go later. In the next full run it had not moved at all after 0.7 s. The test now holds the key until the player has walked, and checks the speed by the page's own clock. This also settles QA_34.

Was that standstill new? Three browsers at once started the game 24 times in each of three series, WebGL 2, old and new in turns. Frames over 0.25 s came only in the first start of a series: in 3 of 3 with the old version (0.40, 0.40, 0.47 s) and in 1 of 3 with the new (0.37 s). An earlier series of the new version had one of 1.03 s. The first step after pressing the key comes after about 180 to 200 ms instead of 220 on WebGL 2, and 100 instead of 155 on WebGPU.

## Limits

- `src/shaderText.ts` depends on the insides of Three r180. Check it before another version.
- The shapes of instanced meshes are no longer released by the memory limit of phones (`src/sectors.ts`). They are small.
- Phones and a first visit were not measured.
