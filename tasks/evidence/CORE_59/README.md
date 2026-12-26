# CORE_59 — Give the player a fine shadow

26 December 2026, one laptop, Chrome without a visible window.

**Seen by the owner:** the shadow of the player is made of blocks, and small movements change its shape in jumps.

**Causes**

1. The sun has three shadow maps, one behind the other. The nearest reached 32 m, so one of its points covered 5.4 cm of ground on foot and 7.4 cm on the bicycle. An arm is two points wide and a tube of the bicycle less than one. CORE_56 had a part in this: the room it keeps for the wide view of a ride made the points up to 20 % larger while riding.
2. Three r180 reads the nearest point of a shadow map and does not blend between points, so borders are drawn as blocks.

**Repair:** the near layer ends at 13 m and the middle one at 60 m (71 before). The card blends the points of every map. On High and Medium the near and the middle map have 2048 points a side, not 1536. Phones and Low keep 1536.

| Before | After |
|---|---|
| ![](old.jpg) | ![](new.jpg) |

## Measured

[shadow.mjs](shadow.mjs) stops the game and shifts only the grid of the shadow maps by 2.5 cm, as a step does. A perfect shadow would not change. Counted are the points of the picture that change visibly.

| | Before | After |
|---|---:|---:|
| Ground in one point at the feet, High, on foot / bicycle | 5.4 / 7.4 cm | **1.7 / 2.3 cm** |
| the same, Low | 5.4 / 7.4 cm | **2.2 / 3.0 cm** |
| Changed points a step, bicycle, High | 14,800 | **4,400** |
| Plaza on foot, High | 6,000 | **2,400** |
| Ugarte on foot, High | 1,900 | **930** |
| Bicycle / plaza / Ugarte, Low | 14,927 / 6,621 / 1,948 | 4,787 / 2,762 / 807 |
| Work of a frame, bicycle / plaza / Ugarte, High | 2.5 / 3.8 / 2.3 ms | 2.4 / 3.8 / 2.2 ms |
| Work of a frame, Low | 2.7 / 3.8 / 2.3 ms | 2.3 / 3.8 / 2.2 ms |
| Triangles, millions, High | 4.17 / 7.31 / 4.48 | 3.83 / 6.96 / 4.28 |

WebGL 2 on the same laptop gives the same shadows: 4,429, 2,416 and 941 changed points.

The time with the graphics card varied too much between rounds to compare (4.5 to 12 ms with both versions).

## Limits

- Between 13 and 32 m one point covers more ground than before (7.7 and not 5.4 cm on foot), and between 60 and 71 m much more, as the far layer starts earlier. In the pictures compared no line showed between the layers.
- The two larger maps take about 14 MB more, if a point needs 4 bytes. This is calculated, not measured.
- The measure is the error against a shifted grid, not against a very fine shadow. A trial with a map of 8192 points failed: a map that changes its size in a running game stopped the picture.
- Not looked at: phones.

Full tests: 1,394 passed, 7 skipped, 0 failed.
