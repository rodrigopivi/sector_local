# Lighting and dry night · 14 December 2026

[Open the lighting comparison](index.html) · [Reference photography and credits](../../../references/README.md)

Select a location and drag the divider. Noche compares the revised dusk and dry night. Other moods compare the original and revised lighting at the same camera and hour. The new Torre y pileta composition has one night image. Ingreso steps through the same doorway in both directions as dusk fades into night and back.

| Photo | Game camera | Review |
| --- | --- | --- |
| [033](../../../references/033.jpg) | [Misti](after/desktop/plaza-Misti.png) | A cooler dawn horizon and delayed haze preserve contrast in the distant towers. The summit stays framed between them. The daylight reference has different cloud cover and sun position. |
| [416](../../../references/416.jpg) | [Torre](after/desktop/light-Noche-Torre.png) and [Torre y pileta](after/desktop/light-Noche-Torre%20y%20pileta.png) | Amber pools fall off across the tower masonry. A cooler recess helps separate the bell. The game retains more ambient fill than the photograph. |
| [417](../../../references/417.jpg) | [Pileta](after/desktop/light-Noche-Pileta.png) and [Catedral](after/desktop/light-Noche-Catedral.png) | Blue light catches the bronze and ripples. Small lamp highlights remain visible on the water. Camera distance and figure bearing are approximate. |
| [616](../../../references/616.jpg) | [Nave](after/desktop/light-Noche-Nave.png) | Aisle highlights stay below the pendant row. Less red tint preserves the pale vault ribs. Some pew ends are still dark. |
| Fixture study | [Bóvedas](after/compact/light-Noche-Bóvedas.png) and [Pórtico](after/desktop/light-Noche-Pórtico.png) | Light fades along the arch ribs and toward the floor. The pattern of paving joints remains readable. Recessed shutters remain close to black. |

## Rendering choices

The four story moods keep their ordering. Noche blends independently to avoid playing the eruption on the way to night. Exposure stays fixed during camera movement. Contact shadows use half-resolution ambient occlusion. The three directional shadow maps are reused while stationary. Lighting and fixture strengths are photographic approximations. The remaining shadows are static and local lamps do not cast their own shadows.

The fountain receives a blue point light. WebGPU also projects four lamppost reflections using the moving water normals. This is an approximation without occluders. The lower-cost path on WebGL 2 or `?reflections=low` on WebGPU skips the projected lamp images and retains the environment map, normal animation and direct lights. Both paths keep the analytic pendant reflections on the nave floor. The lamp pools on the paving, arcades and tower are confined to the receiving materials. No screen-space history or extra reflection camera is needed.

## Checks

- `npm test` passed all 18 tests, including the 35-view tour, live lighting changes, reduced motion and compact fallback.
- `LIGHT_REVIEW=after QA_DIR=/tmp/aqp-light-review node tools/capture.mjs` after a production build. Chrome 159 matched 64 of 64 repeated pairs with no console errors. Each renderer recorded one Misti view, six views in five moods and one additional night composition. [Desktop WebGPU](after/desktop/run2.json) uses 1280 × 720. [Compact WebGL 2](after/compact/run2.json) uses 800 × 450. These are browser captures on one computer. Physical phone performance remains unverified.
- The [pre-change desktop baseline](before/desktop/run2.json) had one mismatch at dawn in Pileta. See [run one](before/desktop/light-Amanecer-Pileta.png) and [run two](before/desktop/light-Amanecer-Pileta-mismatch.png). The viewer uses run one. This is the separate QA_09 reproducibility investigation. No tolerance was added. The focused matrix does not replace the full QA route.
- `THRESHOLD_DIR=/tmp/aqp-doorway node tools/check-threshold.mjs` samples the central door at 100 ms simulation intervals. Both [WebGPU](threshold/WebGPU/trace.json) and [WebGL 2](threshold/WebGL2/trace.json) traverse 31 steps each way. Eleven saved views per direction per backend include steps 13–18. The paired images match exactly, with no visible light jump or outside reflection crossing the door in these samples.
- `node tools/check-material-viewer.mjs` checked the 64 lighting cases and 22 threshold comparisons at 390 and 1280 px widths.

FX_04 can reuse the Noche lighting and Pileta, Pórtico, Bóvedas and Nave views as the dry controls. Rain is pending.
