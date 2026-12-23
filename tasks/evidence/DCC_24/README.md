# DCC_24 evidence • Puente Bolognesi in Blender

23 December 2026

**The bridge exists as a model and matches an open photograph closely from the photographer's place. It is not in the game yet.** ENV_87 places it with the streets, the river and La Marina.

![Left column, photographs: John Seb Barber (CC BY 2.0), Liv0017 (CC BY-SA 4.0), Fernando Garreaud (public domain). Middle, the model in WebGPU. Right, WebGL 2. Last row, WebGPU: north side, deck, La Marina](compare.jpg)

The ground, river, roads, sky and light in these pictures are plain test shapes. The picture contains a CC BY-SA photograph, so it is shared under CC BY-SA 4.0. Drawn in headless Chrome on a laptop.

## What it is

- Six arches, pillars, two round towers, mouldings, feet, slab edge, iron railing and five lamps. Dimensions come from [bridge.json](../../../references/puente-bolognesi/bridge.json). Sources and confidence are in its [README](../../../references/puente-bolognesi/README.md).
- Level zero is the road at the east end. The road climbs 1.75 m to the west.
- Road, sidewalks, river, river wall and banks are not part of it. The small platforms over the towers are.
- [The script](../../../assets-source/blender/architecture/puenteBolognesi/bridge.py) uses the helpers of La Compañía. The masonry is a shader in [bridge.ts](../../../src/puenteBolognesi/bridge.ts), adapted from Puente Grau, where it is not exported.

## Compared with photographs

| Photograph | Agrees | Differs |
|---|---|---|
| `downstream.jpg` | Arches, towers, brick arch, cone, slab, railing, lamps. The camera was calculated from six points of the bridge, which then fall within 26 pixels of 1920 | Real stones are less regular, with wider joints and damp marks. Trees and the weir are missing |
| `railing.jpg` | Pointed arches, spear bars, three rails, curls, handrail, curve on the tower | Twisted bars, small double hooks and padlocks are left out. The curls are coarse close up. Similar view, not the same camera |
| `garreaud.jpg` | Order and shape of arches and towers | Taken before La Marina and the iron railing. Similar view only |

**The lamps follow the photograph, not the drawing.** The 2001 elevations show lamps on both sides, 4.65 m tall. The later photograph shows them on the north side only. With the calculated camera they are about 6.4 m tall.

**Estimated or simplified:** width of the stone part, water level, depth of the feet, how far the north feet stand out, spacing of the railing bars (0.3 m), size of single stones, colours. No open photograph shows the north side or the walkers' arch.

**Left out, but real:** the straight stair on the north side, the flat-topped block on the south side at the east end, the weir, and drain pipes.

## Size

| | WebGPU | WebGL 2 |
|---|---:|---:|
| Vertex data, triangle lists and railing places | 0.77 MB | 0.72 MB |
| Triangles | 44,389 | 44,389 |
| Meshes | 4 | 4 |

- File: 236,625 bytes, 61,201 with gzip.
- 8,893 triangles are the bridge. 35,496 are the railing bars: one bay of 68 triangles drawn 522 times. The bars throw no shadow, so a shadow pass draws only the bridge.
- Puente Grau has 66,362 triangles and 7.96 MB.
- Sizes are those of the arrays sent to the graphics card, not a reading from the driver. WebGPU takes more because Three.js widens the triangle lists.

**A fault found by the pictures:** as one mesh, the railing bars vanished in WebGL 2. Its uniform block held 16 KB, which is 256 places, and Three.js tries up to 1,000. The railing is now split into three groups of at most 250 that share their geometry, and a test guards it.

## Checks

- `node tools/blender/puenteBolognesi/build.mjs` builds twice with the pinned Blender. Both match the packaged file (SHA-256 `c8e697ec…c420f8`).
- `tests/dcc_24.test.mjs`: 10 passed. Open arches, soffit heights, roads and river under the right arches, faces outwards, clear deck, railing on the slab, pillar outlines, lamps, level, size.
- Type check: passed.
- Full suite without the Playwright files: 1,168 passed, 4 failed, 8 skipped. The 4 failures are all in `tests/capture.test.mjs`, which needs a built game, and none was built. After `npm run build` that file, the leaf picture test (one of the 8 skipped), and the tests of both bridges passed: 30 of 30. The other 7 skipped tests need Blender or local model files named in the environment.
- The railing was split and one tint changed while the suite ran. Type check, build, pictures and bridge tests were run again after that. No other code loads the model yet.
- `node tasks/evidence/DCC_24/view.mjs` draws the views into `qa-output/DCC_24`. `GL=1` for WebGL 2.

**Not measured:** frame time, phones, night light, and the look under the game's own light and stone texture.
