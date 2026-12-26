# CORE_56 — Keep the shadow grid still while riding

26 December 2026, one laptop, WebGPU, quality High, without a visible window.

**Seen by the owner:** while riding, the borders of some shadows flicker in small steps, as if the rider carried a light. On foot they do not.

**Cause:** the sun has three shadow maps around the camera, each a grid of 1,536 × 1,536 points on the ground. Three takes their size from the view. Since CORE_13 the view widens with the speed of the bicycle, from 65 to 74 degrees. So each change of speed gave every point another size, and the borders of all shadows fell on other points in every frame.

**Repair:** a layer keeps its size while the view changes a little. It grows once, with room for the widest ride, and goes back to the exact size after the view has been calm for 180 moving frames. A jump, another picture of the tour or a strong zoom takes the exact size at once.

## Measured

[flicker.mjs](flicker.mjs) keeps the picture still and tells only the shadow layers that the view widens by 0.3 degrees at a time. Points of the picture (of 819,200) that change between two pictures. Leaves, the fountain and birds move in all of them.

| | Nothing widens | Widens, before | Widens, repaired |
|---|---:|---:|---:|
| Ugarte | 189 to 1,028 | 7,534 to 12,889 | 230 to 808 |
| Mercaderes | 545 to 1,245 | 5,346 to 8,832 | 530 to 1,168 |
| Plaza | 32,000 to 37,000 | 26,000 to 35,000 | 17,000 to 27,000 |
| Passage | 57 to 318 | 172 to 932 | 159 to 922 |

The moving leaves and water of the plaza hide the effect there. The view chosen in the passage has hardly any border of a sun shadow, so it shows no difference either.

- Work of a frame at full speed, size of the view against kept size: 3.9 and 3.8 ms in the plaza, 2.2 and 2.2 on Ugarte, 2.5 and 2.6 in the passage, 2.8 and 2.8 on Mercaderes. Triangles at most 1 % more.
- `tests/core_56.test.mjs`: over 1,000 frames of speeding up and slowing down each layer changes its size once (before: in every frame) and a place on the ground keeps its place in the grid. The first test fails with the old code.
- `npm test` in parts: 1,389 pass, 7 skipped, 0 failed. After it only a comment moved.

## What stays

- While riding, a point of the nearest map covers 7.7 cm of ground instead of 6.4 to 7.6, so borders are a little softer at low speed. On foot nothing changes.
- The borders move once when a ride begins and once when it has ended.
- Not looked at: WebGL 2 in the browser and phones. The rule is the same for all.
