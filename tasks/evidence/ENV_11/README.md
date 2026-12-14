# Gardens and streets · 14 December 2026

[Compare seven views and four camera pans](index.html) · [Original photographs and credits](../../../references/README.md)

Select a renderer, move the divider and use the camera menu to step through four drag positions in Jardines, Alameda, Galería or Misti. Water continues to move independently.

| Reference | View | Findings |
| --- | --- | --- |
| [033](../../../references/033.jpg) | [Galería](after/WebGPU/Amanecer-Galería.png) and [Misti](after/WebGPU/Amanecer-Misti.png) | Added height variation and a second crown shape. The first trial covered the eastern bell tower. Moving the western palm within its lawn exposes both towers and the summit. The elevated reference has a different field of view. |
| [48](../../../references/48.jpg) | [Jardines](after/WebGPU/Amanecer-Jardines.png) and [Alameda](after/WebGPU/Amanecer-Alameda.png) | Denser canopies and more irregular ground cover surround the paths. Ribbed lamp bases, wood slats, iron bench scrolls, darker turned posts and alternating sagging links are visible near the camera. |
| [411](../../../references/411.jpg) | [Pileta](after/WebGPU/Amanecer-Pileta.png) and [Jardines pan](after/WebGL2/pan-Jardines-520.png) | Separate yellow flowering clumps sit inside the chain and outside the pool. The fountain figure remains clear. The camera and background differ from the photo. ENV_12 covers the fountain itself. |

Plant locations, sizes and species are artistic estimates. The 14 palms and 20 broadleaf trees use shared geometry with individual scale, orientation and color. Thin leaves use directional backlighting as an approximation. Some distant leaf edges still appear sharp in motion. The four pan samples cannot establish temporal stability at every speed. The street backdrop, ambient life and wind remain unfinished.

## Cost and verification

Run `npm run build` and `GARDENS=1 MATERIAL_DIR=/tmp/aqp-gardens node tools/material-route.mjs` for a fresh recording. The viewer checks use `node tools/check-material-viewer.mjs`. At 390 and 1280 px wide, all 46 garden comparisons loaded. Desktop headless Chrome 159, 1280 × 720, DPR 1. A new page context for each renderer recorded 26,444,210 bytes before and 26,445,865 after. Production files total 28,508,049 bytes. Existing bark and grass assets are listed in the [material library](../../../assets/README.md).

| Whole scene | Draw calls before → after | WebGPU callback ms | WebGL 2 callback ms |
| --- | ---: | ---: | ---: |
| Jardines · near flowers | 103 → 108 | 2.40 → 2.40 | 2.80 → 2.80 |
| Alameda · near hedge and palm | 96 → 101 | 1.90 → 4.60 | 3.60 → 4.30 |
| Galería · distant canopy | 112 → 117 | 2.20 → 4.60 | 1.40 → 4.20 |
| Misti · distant canopy | 91 → 96 | 1.80 → 4.70 | 2.00 → 3.00 |

[WebGPU baseline](before/WebGPU/route.json) · [WebGPU revised](after/WebGPU/route.json) · [WebGL 2 baseline](before/WebGL2/route.json) · [WebGL 2 revised](after/WebGL2/route.json)

Times cover the instrumented JavaScript callback and command submission over 12 drawn samples after three warmup frames. The render loop is throttled. These measurements cannot establish GPU execution time or device fps. The revised logs include an inventory from the merged meshes. Near planting contributes 39,776 triangles in six batches for the hedges and roses. The tree canopy and trunks contribute 276,704 triangles in nine batches, including 245,224 for palms. Furniture and planters add 182,512 in seven batches. Counts are per complete pass before culling, without shadow passes. ART_03 should reduce distant petiole scars, blade segments and chain geometry and retest movement on phones.

## Handoff

ART_04 can use the named Palm 0, Palm 1 and Broadleaf batches. Anchor the trunk bases and vary sway per instance. Preserve branch and frond attachments, match shadow motion and revisit the static shadow cache. Keep trunk positions in gardenLayout.ts aligned with future colliders. The model tests check 0.9 m of clearance on mapped paths, ring alignment, the closed chain perimeter, flower centers and finite palm bases. Full player collision tests remain in CORE_03.
