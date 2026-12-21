# GEN_32 • Independent shop stock

Base 9babecd, claim 5fdd552. This is the builder portion of GEN_06. The default plaza still calls marketBuildings with only the material. GEN_06 should pass a second argument containing the existing display parcel by reference and the resolved uint32 stock seed. The GEN_04 resolver and GEN_06 adapter own validation and selection of the permitted slot. The builder rejects copies, non-display lots and invalid seeds. It reads the supplied seed only when choosing merchandise inside that lot's windows.

## Evidence

Run from the project root with Node 22.19.0. The view script uses the GEN_02 camera and frame sampling in a scratch copy. It injects one stock selection into the Vite development server and leaves the normal route unchanged. Retain previous captures before another run. These samples used the uncommitted builder changes on the claim revision shown in each JSON file.

```sh
node --test tests/gen_32.test.mjs tests/gen_02.test.mjs tests/mercaderes*.test.mjs
node tasks/evidence/GEN_32/views.mjs
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python npm test
python3 tasks/dispatch.py scope GEN_32
python3 tasks/check.py
```

| Measurement | Seed 7 | Seed 8 |
|---|---:|---:|
| Building meshes | 8 | 8 |
| Building triangles | 339,190 | 339,186 |
| Geometry bytes | 29,364,576 | 29,364,208 |
| Median draws, dawn / rain, both renderers | 133 / 134 | 133 / 134 |
| Median CPU ms, WebGPU dawn / rain | 4.3 / 3.6 | 4.8 / 3.6 |
| Median CPU ms, WebGL 2 dawn / rain | 5.1 / 5.6 | 5.3 / 5.2 |

Seed 7 reproduced the pinned GEN_02 mesh buffers and lights. Seed 8 changed only the first masonry batch. Hashing the triangle corners in draw order outside the two recesses gave identical results. The pane attributes, other blocks, lights and original parcels were unchanged. Repeating the new seed and restoring 7 both reproduced their first results.

Production size compared to the preserved GEN_02 reference build went from 27,343,798 to 27,343,843 bytes across 31 files. Gzipped JS increased by 38 bytes using Python gzip at level 9. No new runtime assets.

## Matched views

Headless Chrome at 960 × 600, low quality, scene seed 33, GEN_02 front camera. Each phase used a fresh page. Both backends reported zero page or console errors. Frame medians were 33.3–33.4 ms. One WebGPU dawn control frame reached 133.4 ms. All other captures had p95 of 33.4 ms. These short samples cannot establish a speedup, a sustained frame budget or phone performance.

| View | Control | Changed stock |
|---|---|---|
| WebGPU dawn | [7](gpu-7-dawn-pilot-front.jpg) | [8](gpu-8-dawn-pilot-front.jpg) |
| WebGL 2 dawn | [7](gl-7-dawn-pilot-front.jpg) | [8](gl-8-dawn-pilot-front.jpg) |
| WebGPU rainy night | [7](gpu-7-rain-pilot-front.jpg) | [8](gpu-8-rain-pilot-front.jpg) |
| WebGL 2 rainy night | [7](gl-7-rain-pilot-front.jpg) | [8](gl-8-rain-pilot-front.jpg) |

Compared with the GEN_02 shopfront, La Vicuña keeps its textile sign and changes the yellow and red garments to dark blue and cream. La Merced keeps its shelving and changes the books. Both retain the same central entrance and glazing. At night the unlit books are hard to distinguish and the bright left window silhouettes the shoppers. The keeper visibility concern remains with GEN_07 and GEN_09.

Focused tests passed 39/39. Full npm test passed 614/615. The default keyboard ride timed out waiting for the right turn at riding.integration.test.mjs line 100, including a first retry during concurrent browser work. After the other suite ended, the same unmodified test passed sequentially on the clean 9babecd source and on this candidate (34.42 and 33.34 ms riding frame intervals). This does not resolve the intermittent steering timeout. No test thresholds changed.
