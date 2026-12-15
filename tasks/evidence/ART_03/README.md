# ART_03 • Street textures, first pass

[Compare the matched frames](index.html) · [Startup report](startup-budget.json) · [Previous budget](../QA_10/integration.md) · [Asset sources and bake](../../../assets/README.md)

## What changed

Three 512 px JPEG maps (397,213 bytes combined) replace 12,038,910 bytes of 2K street JPEGs at startup. High streams three 1024 px UASTC KTX2 maps with 11 mip levels (3,842,433 bytes) and local decoder resources after control. Low keeps the JPEGs. Coarse pointers default to Low. Use `?quality=low` or `?quality=high` for paving only. Both dry and rainy materials receive the upgrade together.

## Cold load

Headless Chrome 159.0.8154.59 on Mac, local preview, build `873e6bd`. All four configurations transferred 14,822,367 bytes in 16 requests through control against the 30 MB target. The previous run transferred 26,463,317 bytes. High added 4,411,120 bytes after control for a dry total of 19,233,487 bytes. Rain added 2,691 bytes only after Lluvia. This saves 44% through control and 27% overall on the dry route.

| Renderer | Viewport | Previous control ms | Current control ms |
| --- | --- | ---: | ---: |
| WebGPU | 1280 × 720 | 2088 | 2139 |
| WebGPU | 800 × 450 | 2200 | 2145 |
| WebGL 2 | 1280 × 720 | 3850 | 3803 |
| WebGL 2 | 800 × 450 | 3599 | 3443 |

These single local runs show no consistent timing gain. Neither viewport measures physical phone performance.

## Route and visual review

Use `0ce3e26` with the audit cameras in src/tour.ts and tools/check-scenery.mjs from `873e6bd` for Original. Build with `npm run build` and run `SCENERY_DIR=qa-output/ART_03/compare node tools/check-scenery.mjs --baseline`. Repeat on `873e6bd` without --baseline, retaining the original output. Run `STARTUP_DIR=qa-output/ART_03/budget node tools/startup-budget.mjs` separately on the revised build.

The gallery covers 56 frames at 1280 × 720, DPR 1, reduced motion, seed 419 and matched animation instants. Each renderer folder under paving contains its route measurements. For each of eight views, four warmups preceded twelve samples. Median CPU callback times across 96 samples per configuration follow. Median draw counts per view were unchanged.

| Renderer | Original ms | High ms | Low ms |
| --- | ---: | ---: | ---: |
| WebGPU | 1.90 | 2.10 | 1.70 |
| WebGL 2 | 1.70 | 1.60 | 1.50 |

These timings exclude GPU completion and cannot establish sustained FPS.

[Photo 10](../../../references/10.jpg) shows rows of grey stones converging along the arches. The real road is lighter in daylight and has irregular repairs that the repeating game surface lacks. High preserves the close joints at dawn, with slightly brighter distant paving. Low softens the grain. The lamp reflection remains readable on wet stones. I saw no new seams or missing arches in these views. The organ and dry night fountain provide controls away from the street. Two positions half a metre apart cannot rule out shimmer during a longer walk.

Mean absolute channel differences from Original at Adoquines, on a 0–255 scale, in WebGPU / WebGL 2 order.

| View | High | Low |
| --- | ---: | ---: |
| Dawn | 0.85 / 0.85 | 2.03 / 2.05 |
| Rainy night | 0.38 / 0.37 | 0.81 / 0.81 |

On both renderers the rainy close-up matched High exactly when the upgrade completed during rain. Intentionally blocking the stream produced the exact Low image. The decoder warnings in the blocked cases were expected.

## Still open

The archive toggle shows ART_02 dawn stills at Calle Flores and Órgano. The earliest available revision already includes ART_06, so the original ART_02 executable is unavailable for a matched three-build run. Geometry compression, LOD and culling work, sustained motion review, clue checks and physical laptop and phone tests remain open.
