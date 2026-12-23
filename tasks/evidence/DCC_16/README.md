# DCC_16 • The outside of La Compañía

23 December 2026

**The church is modelled except for its carving, and it is not in the game yet.** Walls, tower, portal, side door, yard and railing match the photographs in shape and proportion. The surfaces between the columns are flat where the real ones are covered in relief, so the front is unfinished.

![Photograph and model from the front](front.jpg)
![Photograph and model from close](portal.jpg)
![Photograph and model from the corner](corner.jpg)
![Photograph and model in low view](raking.jpg)

Left: photographs by DocSlyper (CC BY-SA 2.0), Unukorno (CC BY 3.0), Pavel Špindler (CC BY 3.0) and Whidalgo23 (CC BY-SA 4.0), resized. Sources are in [the reference list](../../../references/compania/README.md). Right: the model with plain colours and a test light, not the game's stone. Each combined picture keeps the licence of its photograph.

## Numbers

17,751 triangles, 276 KB before compression, one mesh for each of seven finishes. Two Blender builds gave the same file. Frame time was not measured because nothing draws it yet.

The full suite ran on a laptop: 1,105 tests passed, none failed or were cancelled, 7 skipped.

## How sizes were found

Widths come from the map and `front.jpg`. Heights come from `front.jpg` and `portal.jpg`. Parts that stand out from the wall look higher from the street than they are, so the portal's heights were corrected after the first comparison. The lower body ends at about 6.5 m, not the 6.8 m in REF_16, and the crest of the gable is at about 15.7 m. All heights remain estimates.

The map draws the yard's east wall 3.7° off square, and the model follows it.

## Simplified or not known

- Carving on all eight flat fields, the figure in the gable, the lettering, and the leaves of the capitals.
- The side door is a simplified shape. Only `corner.jpg` shows it, from far away.
- West side and nave are plain blocks. No photograph shows them, and the nave's height is a guess. Shots A3 to A6 of Rodrigo's walk cover this side.
- The yard gates are drawn shut. The size of the piers and the line of the railing are estimates.
- Stone courses are not drawn. The game's stone material should give them.

## Repeat

```sh
BLENDER_BIN=… node tools/blender/compania/build.mjs
node tasks/evidence/DCC_16/look.mjs qa-output/DCC_16/look
node --test tests/dcc_16.test.mjs
```

## Next

Choose how the carving is made, then place the church with the card that opens General Morán. `stand` in `src/compania/church.ts` holds its position.
