# MOD_14 — Finished shapes as plain arrays

24 December 2026. `packages/world-builder` gives one mesh for each material as plain arrays, with bounds, and `parts` that say which triangles belong to which house or street. Outlines that block the way come from `placeHouse` (MOD_13).

![A street of the invented town](street.jpg)

`src/engine/adapters/shapes.ts` is the only place where they become objects of Three.js. The card speaks of an existing adapter, but there was none. It uses the arrays without a copy. It owns the geometry, the game owns the materials.

## Compared with plain Three.js geometry

The same town, drawn once through the adapter and once as separate triangles with 32-bit normals. Laptop (Apple M4 Max), Chrome headless, 1280 × 720. [Numbers](result.json), made with [view.mjs](view.mjs).

| | Adapter | Plain |
|---|---:|---:|
| Bytes, WebGPU | 173,352 | 279,216 |
| Bytes, WebGL 2 | 150,084 | 279,216 |
| Triangles, view from above, shadow included | 15,515 | 15,515 |
| Draws, the same view | 39 | 39 |
| Shapes left after disposal | 0 | 0 |

- **Pictures:** at most 45 of 921,600 pixels differ by more than 2 of 255, at edges. The origin of the shapes differs, and so does the last digit of a corner.
- Building the whole town took 8 ms, on battery.
- The error 404 in the numbers is the missing icon of the test page.

`tests/mod_14.test.mjs`, 6 tests: normals agree with the order of corners, a house is closed except for the ground under it, what is drawn is what blocks the way, the arrays move to another thread, disposal frees each shape once.

## Decided

- Positions 32 bits relative to an origin, normals four bytes, index 16 bits where it fits. ENG_07 (compression) and ENG_08 may change this. Nothing in the game reads it yet.
- No texture coordinates. Materials of the game work from the position in the world. A game that needs them has to add them.

No phone was measured. Own work.
