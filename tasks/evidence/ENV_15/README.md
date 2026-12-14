# Cathedral light · 14 December 2026

[Open the comparison gallery](index.html) · [Reference credits](../../../references/README.md) · [Earlier interior](../ENV_13/index.html)

The baseline uses a38f066 with the same extra camera positions as the revised build. The five study views appear only with `?naveAudit`. The normal tour keeps its existing 35 views.

## Visual review

- **Photo 616.** Follow the center seam under the first medallion. Light now breaks across the tile faces. The 85 cm offsets put the highlights on opposite sides of the seam. Avance moves three metres along the left track. The side fixtures add softer pools beside the pendant reflection. The floor still looks warmer and the medallions more raised than in the photo.
- **Photo 62.** Compare the capitals and the gaps between the pilasters at the curved end of the sanctuary. A recessed plaster surface, shaded ledges and warm light near the candle stands give the altar a clearer silhouette. The side view exposes the edge of the table and the relief on the stalls. The carvings and figures remain simplified, and the positions and red trim are interpretations.
- **Photo 54.** All three organ crowns fit in the frame. The round mount below the central pipes is empty. The organ still has more regular woodwork than the reference.

The floor estimates reflected light from three rows of fixtures using the camera position and a fixed polish map. It cannot reflect moving characters. Shadows are baked into vertex colors. No new light or reflection pass was added. The interior remains dry and free of combat.

## Reproduction

Run `npm test` and `node tools/check-streets.mjs --nave` with Chrome installed. The shared capture tool defaults to street views without the flag. Interior captures go to `qa-output/ENV_15` unless NAVE_DIR is set. Each renderer folder contains a route.json with hashes, timings and errors.

Headless Chrome, 1280 × 720, scale 1, reduced motion. Each view discards three callbacks and retains twelve. The table reports medians of the ten view medians. CPU time covers the instrumented animation callback. Timing variation in these short samples does not establish device performance.

| Renderer | CPU before → after (ms) | Frame interval before → after (ms) |
| --- | --- | --- |
| WebGPU | 4.15 → 3.70 | 49.80 → 49.90 |
| WebGL 2 | 3.55 → 3.35 | 49.90 → 49.95 |

Draw counts stayed unchanged at 41–54 per view. Canvas-ready transfer increased from 26,453,805 to 26,454,550 bytes on both renderers. These figures exclude the audit camera difference because both builds include it. QA_10 tracks first control.
