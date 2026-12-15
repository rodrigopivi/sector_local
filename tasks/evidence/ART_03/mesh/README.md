# Indexed arcade geometry

[Buffer measurements](buffers.json) · [Meshopt streams](arcades.meshopt) · [Stream offsets and formats](arcades.json) · [Fixed cameras](route.json) · [Flores steps](walk.json)

## Delivery decision

Keep the generated arcades in the game. The bake would add 822,313 bytes of gzipped geometry alone plus metadata and a decoder. Procedural construction also keeps the provisional bay counts configurable. Instead of expanding every Three.js primitive into triangle soup, the renderer now retains existing indices. The floor range still selects complete triangles and keeps UV and normal splits intact.

| All three frontages | 620085e | 75756e8 |
| --- | ---: | ---: |
| Stored vertices | 268,386 | 166,151 |
| Attribute and index bytes | 11,952,624 | 7,847,416 |
| Meshopt stream bytes | 3,928,265 | 2,634,522 |
| Meshopt with gzip | 1,373,406 | 822,313 |

Counts include positions, normals, UVs, colors and indices once per batch. Instance matrices, materials, textures, temporary construction memory and driver allocations are excluded. The 34.3% reduction applies to these arcade buffers only. All 42 pairs match when expanded in draw order, including SHA-256 over the four attribute arrays, instance count and distant draw range.

The archived binary holds geometry streams only. Decode each slice with meshoptimizer 0.22.0 decodeGltfBuffer using the corresponding manifest count, stride and mode. Each stream was decoded and compared byte for byte as part of the bake. The tool uses the existing locked development dependency. No decoder or binary is imported into the runtime.

## Reproduction

For each revision use the harness and baking tool from 75756e8. Use separate output folders per build. Run browser jobs sequentially.

```sh
SCENERY_DIR=qa-output/ART_03/mesh-new node tools/bake-scenery.mjs --arcades
npm run build
SCENERY_DIR=qa-output/ART_03/mesh-views node tools/check-scenery.mjs --arcades
SCENERY_DIR=qa-output/ART_03/walk-new node tools/check-scenery.mjs --walk
STARTUP_DIR=qa-output/ART_03/mesh-budget node tools/startup-budget.mjs
```

The original fixed set uses the previous floor pass at the same runtime entry index-BqUp8SN2.js. The revised entry is index-Bf7pZcC8.js. Headless Chrome 159.0.8154.59 on Mac, 1280 × 720, DPR 1, reduced motion, seed 419. Reports pair earlier and revised results in that order. Compare PNG SHA-256 first and use compareImages in tools/capture.mjs for any unequal files. A zero delta means identical files. The walk uses the audit camera in 25 steps of 25 cm toward Flores. This is a visibility test across the distance threshold, not a collision route or a continuous FPS measurement.

## Visual review and cost

[Original gallery](../floor-gallery.png) · [Indexed gallery](gallery.png) · [Flores before the detail change](Flores-11.png) · [Flores after](Flores-12.png) · [Cold startup](startup.json)

WebGL 2 produced identical files on all 78 comparisons across High and Low. WebGPU matched six files exactly. On WebGPU each paving level differed at 11 of 14 fixed views and all 25 walk positions. The largest fixed count was 5,121 pixels at Bandera (0.56% of the frame). The largest single channel change was 19/255 in the Municipal gallery. Walk differences affected at most 2,810 pixels, entirely in the upper 220 rows, with a maximum channel change of 10/255. Keep the earlier captures and exact checks. The data does not isolate which part of WebGPU rasterization accounts for the differences.

I inspected the gallery, flag and Flores transition. I saw no missing arches, broken trim or visible new seam. The gallery retains the line of lamps, repeated stone bays and continuous railing in [photo 20](../../../../references/20.jpg). The floor is still darker and the benches more uniform. The upper arches and roof finials remain legible under the flag, though [photo 21](../../../../references/21.jpg) shows a taller exposed pole from a different angle. Across Flores steps 11 and 12 all renderers restored 68,040 submitted elements while keeping 63 draws. The camera crosses a planted bed for the visibility study.

| Fixed route | Draws | Submitted elements | High CPU ms before → after | Low CPU ms before → after |
| --- | ---: | ---: | ---: | ---: |
| WebGPU | 1,291 | 58,824,513 | 1.70 → 1.60 | 1.70 → 1.70 |
| WebGL 2 | 1,053 | 46,368,477 | 1.45 → 1.60 | 1.50 → 1.60 |

Counts sum mean frames at the 14 views. Index reuse leaves counts unchanged. CPU times are pooled medians of 12 callbacks per view after four warmups. These runs show mixed timing and do not establish a frame rate improvement. The transfer for the entry script increased by 33 bytes. Worst cold transfer through control was 14,869,899 bytes in four QA_10 scenarios. Physical laptop and phone review is still open.

[Independent repeat](repeat.json) · A fresh High WebGPU run of both commands on the revised entry reproduced all 39 revised PNG files byte for byte. This supports reproducibility for the sampled views. The rainy Pileta investigation on Iris's separate pinned build remains independent.
