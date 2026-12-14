# Cathedral interior · 14 December 2026

[Compare the interior](index.html) · [Photo sources and credits](../../../references/README.md)

Select a view and drag the divider. Nave, Altar and Órgano include dawn and dusk. Piso looks down the aisle. Ingreso shows the approach and turn at dawn. The photos below each comparison are visual references taken with different lenses and from different positions.

| Views | Photos | Review |
| --- | --- | --- |
| [Nave](after/WebGPU/Amanecer-Nave.png) and [Piso](after/WebGL2/Piso.png) | 616, 61 | Crossed ribs, pendant pools, leaf capitals and wood grain. Warm highlights follow the pendants down the stone aisle. The floor inlays and central walking line stay legible. |
| [Altar](after/WebGPU/Amanecer-Altar.png) | 62, 68, 610 | Fluted choir stalls, pierced-looking floral reliefs, stepped sanctuary canopy, brass candle stands and radial vault ornament. The apse and figures are still simplified. |
| [Órgano](after/WebGPU/Amanecer-Órgano.png) | 54 | Warm metal and paler pipe ranks, winged figures, turned trim and side rosettes. All three crowns fit at the 1.65 m eye height above the floor. The brass cartouche stays blank. |
| [Ingreso 25](after/WebGPU/Ingreso-25.png) and [35](after/WebGL2/Ingreso-35.png) | 64, 65, 67 | Two registers of niches at the crossing and fluted pediment surrounds replace the invented cross panels. Exact locations, repetitions and iconography remain unverified. |

The design uses estimated bay dimensions, fixture positions, ornament, choir spacing, floor pattern and altar and organ orientation. Keep these out of riddle answers until field verification. The Cathedral remains a protected space free of combat. STORY_05 retains the empty Organ seal group at local (−39.19, 3.24, 0). No story interaction was added.

## Tests and cost

Run `npm run build`, then `INTERIOR=1 MATERIAL_DIR=/tmp/aqp-interior node tools/material-route.mjs`. The route compares exact PNGs at 25, 35, 45 and 75 in each direction around the 100 turnaround. Both WebGPU and WebGL 2 passed. The 24 viewer combinations also loaded at 390 and 1280 px in `node tools/check-material-viewer.mjs`.

The floor projects the reflected camera ray to the nearest pendant in local space and softens the result with stone veining. Pendant spacing and height are shared with the geometry. This omits occlusion and reflections of people, pews and architecture. ART_06 should review falloff, deep shadows near the pews and the transition through the portals under changing light.

Headless Chrome 159, 1280 × 720, DPR 1. Both renderers recorded the following median draws at dawn and dusk across 12 callbacks after three warmups.

| View | ENV_12 | ENV_13 |
| --- | ---: | ---: |
| Nave | 49 | 51 |
| Altar | 37 | 39 |
| Órgano | 36 | 39 |

Transfer rose from 26,447,234 to 26,449,674 bytes. Grain and floor veining are generated locally. Median callback intervals around 50 ms in this setup do not establish device performance. See the [WebGPU](after/WebGPU/route.json) and [WebGL 2](after/WebGL2/route.json) captures for callback timings and build hashes.
