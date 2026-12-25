# MOD_09 — Units, frames, lines, floors and sectors

24 December 2026. The first part of `packages/world-builder`. [Its page](../../../packages/world-builder/README.md) lists units, axes and tolerances. They are the conventions the game already has. No code of the game moved, and the game does not use the package yet.

| Part | What it settles |
|---|---|
| Units | Metres, axes, yaw, left and right, height datum, order of corners. Finished points lie on a grid of 1/1024 m |
| Frames | A place inside a place, there and back |
| Line | Height, slope and direction along a street, the nearest place, corners that keep the width in a bend. Refuses repeated points and turns over 135° |
| Floors | Several over one place, and which one somebody at a given height stands on |
| Sectors | Stable names, origins, and cutting at borders |

## Found while testing

- **A four-cornered piece of a street is not flat** when the street falls and bends. Drawn and walked ground differed by up to 5 cm. `ribbon` makes triangles, which are always flat.
- **Cutting at one border after another moved points** by a step of the grid, so neighbours did not meet. Each edge now gets all its border points at once.

## Checks

`tests/mod_09.test.mjs`, 7 tests: 500 random frames there and back, a falling street with a bend, a bridge above it, and 300 random triangles far from zero cut into sectors. Every inner seam has the same 32-bit points on both sides.

Not here: terrain (MOD_10), crossings (MOD_11). Own work. No data of Arequipa.
