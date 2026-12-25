# ENG_12 — Edit placements with undo

25 December 2026. **Adopt.** The debug menu (backtick key, development server only) has a new switch, **Editar**. It moves, turns and changes the 13 parked bicycles of the two plazas, and gives the result as a checked patch. How to use it is in [src/debug/README.md](../../../src/debug/README.md).

| | |
|---|---|
| ![Selected, with handles and collision boxes](webgpu-boxes.jpg) | ![Turned and painted, WebGL 2](webgl-turn.jpg) |
| A click in the picture selects. Collision boxes are on. | Turned, painted, with a basket (WebGL 2). |
| ![Red box over the neighbour](webgpu-refused.jpg) | ![The result with the menu closed](webgpu-edited.jpg) |
| Red: letting go here puts it back and says why. | The same edit with the menu closed. |

## Who owns what

- `src/debug/edits.ts`: the patch, its checks and the history. No scene, so the tool and GEN_24 can use it.
- `src/debug/editor.ts`: selection, Three's TransformControls, the fields. Everything it adds to the scene belongs to one `mount` (ENG_10) and leaves with it.
- `tools/generative/editor/preview.mjs`: checks a patch, prints the new definitions and serves the game with them in place of the old ones.
- `src/vehicles/parking.ts` stays the only definition. A person copies accepted values there. Nothing here writes to it.

A patch names bicycles by ID and holds only the fields that changed, each with the value it replaces:

```json
{"format":1,"kind":"parked-bicycles","changes":{"plaza-north-b":{"from":{"x":-25.4},"to":{"x":-24.4}}}}
```

IDs cannot change, and nothing can be added or removed. If a definition has changed since, the patch is refused.

## A clean session shows the same

`tests/eng_12.test.mjs` works with the mouse in the running game, takes the patch out, and starts two new browsers: one loads the patch through the menu, the other has it in the definitions, as after somebody accepted it. The collision boxes are equal in all three. Share of the points around the bicycle that differ clearly (the tree above it moves in the wind):

| Compared | WebGPU | WebGL 2 |
|---|---|---|
| Edited and as defined | 14.5 % | 14.0 % |
| Edited and loaded in a clean session | 1.0 % | 1.1 % |
| Loaded and in the definitions | 1.2 % | 1.2 % |
| Editor switched off and as defined | 0.5 % | 0.6 % |

The edited bicycle is built by the same function as the plaza. Its points are within 0.01 mm of the ones it has once accepted.

## Cost and control

- Production: 66 files, the same byte for byte with this card and without it (`59e13ec`).
- Development, laptop, Chrome headless, 1280 × 720, quality High, six seconds each in turns, made with [view.mjs](view.mjs). Median work per frame: WebGPU 3.8 to 4.0 ms off, 3.8 to 4.0 ms on; WebGL 2 3.8 to 4.0 ms off, 3.7 to 3.9 ms on. No cost shows. Files: [WebGPU](webgpu.json), [WebGL 2](webgl.json).
- Six rounds on and off with an edited bicycle: 290 geometries on, 281 off, every time.

## What cannot be edited yet, and why

| Placement | Reason |
|---|---|
| Place of a bicycle that leans on a lamp | The lamp decides it. Its looks can change. |
| Resident, bicycle and shop front of the pilot in Mercaderes | They have definitions, but the game's adapters refuse any place other than the measured one (`Placement differs from the measured pilot`). They need to accept a checked place first. |
| Lots and houses of Mercaderes | They are defined, but built once into shared meshes with their doors and walls. One lot cannot be built again alone. |
| Benches, lamps, trees, planters | Lists of coordinates without IDs, and other lists depend on them. |
| Cameras, dialogue, missions | They have no place to grab. They belong to GEN_24. |

## Limits

- **Riding.** The riding code reads the definitions once at the start. In an edited session the bicycle is still taken from its old place, and then a second one shows. In the preview it can be reached at its new place (tested).
- The menu blocks the walk, so the view stands still while editing. Close it to walk elsewhere. The edits stay.
- A click takes the nearest bicycle within 40 m, also behind a wall.
- The editor knows fewer rules than the tests of the definitions, which also want a free walk beside each bicycle and a place in the furniture rows. Run them before accepting a patch.
- Residents keep their own copy of the obstacles, so they do not avoid an edited bicycle until it is accepted.
- No phone was measured.

## Tests

Full `npm test` at `6bbaa14`: 1,439 tests, 1,431 passed, 7 skipped, 1 failed: `ride a parked bicycle with the keyboard on WebGL 2`, which found the rider already `riding` where it expects `mounting`. Repeated alone in turns, it passed 8 of 8 on this card and 8 of 8 on `59e13ec`. The mounting clip lasts 0.8 s and the test asks for the phase in a second call after the key, so a pause between the two would explain it. That was not proven.
