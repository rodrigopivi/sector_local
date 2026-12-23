# DCC_18 evidence • Puente Grau in Blender

**The bridge exists as a model and matches the open photographs closely. It is not in the game yet.** ENV_77 places it with the river, banks and roads.

![Photograph by Velune15 (CC0), then the model in WebGPU and in WebGL 2. Below, the south side and the deck](compare.jpg)

The ground, water and sky in these pictures are plain test shapes.

## What it is

- Three old stone arches, the newer 13 m arch over the second road, pillars, walls, cornice, parapets, balusters and lamps. Dimensions are read from [bridge.json](../../../references/puente-grau/bridge.json) (REF_17).
- Road, sidewalks, river and banks are not part of it.
- [The script](../../../assets-source/blender/architecture/puenteGrau/bridge.py) uses the helpers of La Compañía. The masonry is a shader in [bridge.ts](../../../src/bridge/bridge.ts), not a photograph.

## Compared with photographs

| Photograph | Agrees | Differs |
|---|---|---|
| `arches.jpg` | Arches, wedge stones, dark pillars on wider feet, cornice, brackets, lamp with three lanterns | Real stones are rougher and less regular. The camera position was matched by eye |
| `deck.jpg` | Thick parapet with wavy cap stones, green lamps, white balusters towards the city | Real lanterns widen more and have a crown |

**Estimated or simplified:** the walls beyond the end pilasters, the back of the road arch, the drain opening, the size of single stones, and the number of balusters and lamps towards the city. No open photograph shows the north side, so it mirrors the south.

## Size

| | |
|---|---|
| File | 476,631 bytes, 110,744 with gzip |
| Triangles | 66,362 |
| Vertex data in memory | 7.96 MB, the same in WebGPU and WebGL 2 |
| Draws | 1, plus 1 for each shadow pass |

The vertex data is the size of the arrays sent to the graphics card, not a reading from the driver. Balusters and lamps are stored once in the file and copied when it loads. Frame time and phones were not measured.

## Checks

- `node tools/blender/puenteGrau/build.mjs` builds twice with the pinned Blender. Both match the packaged file (SHA-256 `d6f2d954…dcbcb1`).
- `tests/dcc_18.test.mjs`: 5 passed. Arches open at the surveyed places, crown height within 3 cm, faces turned outwards, nothing standing on the road, lanterns using the value that the street lights at night.
- Full suite: 1,142 passed, 0 failed, 7 skipped. The cap stones, lamp posts and tints were refined while it ran. After that the bridge tests and the type check were run again. No other code loads the model yet.
- `node tasks/evidence/DCC_18/view.mjs` draws the views. Add `GL=1` for WebGL 2. It writes to `qa-output/DCC_18`, which must exist.

ENV_77 added the north faces of the pillars, which were missing. The numbers above are for the corrected file.
