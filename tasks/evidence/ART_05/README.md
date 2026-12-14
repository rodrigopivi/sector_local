# Sillar and paving · 14 December 2026

[Compare the original and revised surfaces](index.html) · [Source library](../../../assets/README.md) · [Original photo credits](../../../references/README.md)

## Photo review

| Reference | Sunrise | Afternoon | Observations |
| --- | --- | --- | --- |
| [00](../../../references/00.jpg) | [Pórtico](after/WebGPU/Amanecer-Pórtico.png) | [Pórtico](after/WebGPU/Tarde-Pórtico.png) | Recessed mortar and darker bases now distinguish courses from the plinth. The photo is oblique and wider. Capital carving and shafts still need ENV_10. |
| [10](../../../references/10.jpg) | [Calle Flores](after/WebGPU/Amanecer-Calle%20Flores.png) | [Calle Flores](after/WebGPU/Tarde-Calle%20Flores.png) | Cobbles are more legible in shade and wear varies along the street. The photo has stronger direct sun. The fronts still need more depth. |
| [30](../../../references/30.jpg) | [Bóvedas](after/WebGPU/Amanecer-Bóvedas.png) | [Bóvedas](after/WebGPU/Tarde-Bóvedas.png) | Chamfers pick up grazing light, while shade reveals the joints and runoff. This view is inside the west arcade. The photo shows it from the street. |
| [48](../../../references/48.jpg) | [Jardines](after/WebGPU/Amanecer-Jardines.png) | [Jardines](after/WebGPU/Tarde-Jardines.png) | Rectangular paving varies in tone and catches the light along chipped edges. The photo's canopy and ground cover are denser. ENV_11 covers those. |

The four-step camera pans in each folder use the same drag offsets. The patterns remain attached to the surfaces. Fine mortar lines can still break into short segments at oblique angles. Check this again at native phone resolution in ART_03. The current pass does not certify hardware performance or field dimensions.

## Scale and cost

The CC0 procedural sillar and Poly Haven street maps retain their original 1024² per metre and 2048² per two metres respectively. A seeded 256² field varies weathering across instances. The plaza, Cathedral approach and forecourt share three new 1024² RGBA maps for color, tangent normals and packed occlusion and roughness. These are generated once per scene in [stone.ts](../../../src/stone.ts), using about 16 MiB of GPU storage with mipmaps for the three maps alone. No additional texture requests or reference photos are shipped. The 5.6 m repeat contains eight by ten slabs, each nominally 700 × 560 mm. Cathedral mortar is 7 mm behind the face. Step tops remain at 0.1975, 0.3125 and 0.4275 m above the local origin. All dimensions are estimates.

| Chrome 159 · 960 × 540 · DPR 1 | Transfer bytes | Calls by view¹ | Callback ms | Interval ms |
| --- | ---: | --- | ---: | ---: |
| [WebGPU before](before/WebGPU/route.json) | 26,440,552 | 38 / 77 / 62 / 103 | 3.85 | 49.65 |
| [WebGPU after](after/WebGPU/route.json) | 26,441,847 | 39 / 77 / 63 / 103 | 2.90 | 49.85 |
| [WebGL 2 before](before/WebGL2/route.json) | 26,440,552 | 38 / 77 / 62 / 103 | 3.40 | 49.85 |
| [WebGL 2 after](after/WebGL2/route.json) | 26,441,847 | 39 / 77 / 63 / 103 | 4.55 | 50.00 |

¹ Pórtico, Calle Flores, Bóvedas and Jardines in that order. Both moods gave the same call counts. The new paved surfaces cost one additional draw in two views. Production files total 28,495,482 bytes before and 28,498,759 after. The logs contain per-file SHA-256 digests and resource timings from fresh page contexts at canvas readiness.

Run `npm run build` then `MATERIAL_DIR=/tmp/aqp-materials node tools/material-route.mjs` with local Chrome. Keep both recorded folders intact. The harness counts graphics draw submissions during animation callbacks, discards three initial drawn frames per stop and samples twelve. Times summarize the eight per-stop medians across two moods. The callback includes JS instrumentation and command submission. Frame intervals include the existing render throttle. WebGL 2 callback time rose in this sample. Neither interval nor callback measures GPU execution time. Repeat on actual devices for ART_03. The water continues moving, so use this route for visual and cost comparisons. QA_09 tracks exact image reproducibility separately.
