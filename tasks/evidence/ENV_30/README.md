# ENV_30 • Moving camera review

At the street corner, the stone courses now turn continuously around the building. The close door still has a deep reveal and a visible wood grain. The oblique arcade view retains its grilles, sill and recessed doorway. Fine bars, contrasting stone joints and shadows still move by individual pixels. The Cathedral window is a precision control. Its masonry was left alone.

## Changes between successive frames

Each column links to a representative still. Smaller counts mean fewer large changes during the same camera movement.

| View | WebGPU before | Lens only | WebGPU final | WebGL 2 before | WebGL 2 final |
|---|---:|---:|---:|---:|---:|
| Street corner | [4145](before/webgpu-corner.jpg) | 4033 | [1791](final/webgpu-corner.jpg) | [4400](before/webgl2-corner.jpg) | [1794](final/webgl2-corner.jpg) |
| Door jamb | [5720](before/webgpu-jamb.jpg) | 4904 | [1341](final/webgpu-jamb.jpg) | [3286](before/webgl2-jamb.jpg) | [1340](final/webgl2-jamb.jpg) |
| San Agustín arcade | [3195](before/webgpu-arcade.jpg) | 2307 | [1637](final/webgpu-arcade.jpg) | [1629](before/webgl2-arcade.jpg) | [1638](final/webgl2-arcade.jpg) |
| Side elevation | [1346](before/webgpu-end.jpg) | 1417 | [1216](final/webgpu-end.jpg) | [1402](before/webgl2-end.jpg) | [1212](final/webgl2-end.jpg) |
| Cathedral window | [1952](before/webgpu-window.jpg) | 1532 | [1532](final/webgpu-window.jpg) | [2710](before/webgl2-window.jpg) | [1828](final/webgl2-window.jpg) |
| Distant openings | [8649](before/webgpu-far.jpg) | 6240 | [1460](final/webgpu-far.jpg) | [11449](before/webgl2-far.jpg) | [2154](final/webgl2-far.jpg) |

Headless Chrome, 1280 × 720, High, dry dawn, settled tour with the walking near plane and a fixed field of view per shot. Each sample moves the camera sideways 0.15 mm. Counts sum green-channel changes over 30/255 across 11 successive pairs in the central 960 × 490 region, before JPEG encoding. They include normal edge motion and shading. This is a sensitivity test, not a count of visible flashes. No physical phone or live player review.

The arcade on WebGL 2 was roughly flat overall (1,629 → 1,638), despite the corrected threshold. The other eleven comparisons improved. Separate checks entering walk mode, holding W and returning to the tour confirmed that both backends switch from a 25 cm near plane to 18 cm and back.

The WebGPU control changes only the near plane from 7 to 18 cm on the original scene. This helps distant detail. Ray tests isolate the separate problem of two faces at exactly the same depth. All four tests failed on the original build. A second pass under San Agustín traced the strongest remaining cluster to the shared 75 mm strip of the arcade and stair landing. The last pass also joins the curb to the slab edge.

## Cost at the corner

| Renderer | Frame ms | CPU ms | Draws | Triangles |
|---|---:|---:|---:|---:|
| WebGPU | 16.68 → 16.66 | 2.38 → 1.17 | 35 → 35 | 123997 → 123985 |
| WebGL 2 | 16.69 → 16.66 | 2.72 → 1.04 | 35 → 35 | 123997 → 123985 |

Short headless samples include run-to-run noise. See the raw JSON beside each set of stills for timings and errors. Production entry JavaScript grew from 1,061,953 to 1,062,318 bytes uncompressed (+365). No new runtime assets.

## Reproduction

Run `node --test tests/facades.test.mjs` for the joints. Run `NEAR=.18 RUN=final node tasks/evidence/ENV_30/review.mjs` for the comparison on the corrected scene. For the baseline, copy the script into a checkout of dabd2df with dependencies installed and run it there with `RUN=before`, then `NEAR=.18 MODES=webgpu RUN=lens`. Outputs go to `qa-output/ENV_30/`. The final JSON also records the most active 10 × 10 pixel regions.
