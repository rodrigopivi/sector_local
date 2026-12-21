# GEN_06 · Mercaderes display

Base 00242c0. The test host substitutes [shop.json](../../../content/pilot/shop.json) into the GEN_31 revision 2 fixture, validates and resolves it, then calls the existing marketBuildings once with bindFrontage(scene).stock. GEN_12 owns startup. No builder, runtime route or asset changed. The wall origin is unsuitable for spawning. Use entrance for approach and counter and lookAt for the keeper.

Run from the root with the GEN_25 environment configured.

```
node --test tests/gen_*.test.mjs tests/mercaderes*.test.mjs
npm run build
node tasks/evidence/GEN_06/views.mjs
python3 tasks/dispatch.py scope GEN_06
python3 tasks/check.py
```

119/119 focused checks passed. The 54 parcel pavement samples and doorway tests passed. Seed 7 reproduces all GEN_02 buffers and lights (339,190 triangles, 29,364,576 geometry bytes). Seed 8 reproduces the isolated GEN_32 variant (339,186 triangles). GEN_32 checks every triangle outside the two recesses. Both use eight meshes and two materials. The production build matched the combined GEN_04 build byte for byte.

Parallel npm test on the integrated resolver passed 625/629 with a stalled debug process stopped manually, a plaza capture timeout and two bicycle failures. All 16 checks in those three files passed together with node --test --test-concurrency=1 tests/debug.test.mjs tests/plaza.test.mjs tests/riding.integration.test.mjs. Parallel timing remains unreliable.

## Matched views

The capture script keeps prior runs in qa-output/GEN_06 and refuses to overwrite them. Compare the 960 × 600 GEN_02 front pose, low quality, city seed 33. Only the stock seed changes.

| Backend | Dawn | Rainy night |
|---|---|---|
| WebGPU | [7](gpu-7-dawn-pilot-front.jpg) / [8](gpu-8-dawn-pilot-front.jpg) | [7](gpu-7-rain-pilot-front.jpg) / [8](gpu-8-rain-pilot-front.jpg) |
| WebGL 2 | [7](gl-7-dawn-pilot-front.jpg) / [8](gl-8-dawn-pilot-front.jpg) | [7](gl-7-rain-pilot-front.jpg) / [8](gl-8-rain-pilot-front.jpg) |

The yellow and red garments become navy and cream. Books shift on the shelves. The central door, signs, glazing and pavement match the original.
At rainy night the textile window silhouettes the shoppers and the books lose contrast. Both backends matched GEN_32 draw counts (133 dawn, 134 rain) with zero reported errors. Median frame intervals were 16.7 ms and p95 16.7–16.8 ms in short headless Chrome samples. No phone or sustained performance claim.
