# Photographic review · 14 December 2026

[Open the comparison gallery](index.html) · [Source credits](../../../references/README.md) · [Historic pairs](../QA_08/index.html) · [Rain crossings](../FX_04/index.html)

**Status — prepared for ART_03 and QA_03.** The 12 photographic comparisons use the original QA_08 selections, the ART_02 desktop baseline and the latest available comparable archived WebGPU view. The labels identify the build for each frame. The six additional FX_04 comparisons isolate rain at night. All frames are existing evidence. This review grants no visual approval.

Use the view selector or arrow keys. Select any image to inspect it at full resolution. The first twelve entries link to the Commons source and license for the exact photograph. Angles, lighting and field of view vary. A reference can support a shape comparison even when its exposure cannot guide color matching.

## Proposed corrections in review order

| Priority | Evidence | Module and proposed work | Verification |
| --- | --- | --- | --- |
| 1 | [San Agustín](index.html#37), [Flores](index.html#10), [Misti](index.html#033) | **ENV** · The blank wall beside the Cathedral and abrupt ends of both streets flatten the plaza. Give the ends visible depth with recesses, return façades and staggered roof lines. Avoid guessing storefront identities. | Check the same three views and a lateral walk. Preserve both tower silhouettes and the summit. |
| 2 | [Nave](index.html#616), [altar](index.html#62), [organ](index.html#54) | **ART / ENV** · Break up the narrow center stripe of reflected light on the aisle. Review capital shadows and repeated ornament from the side before adding geometry. | Capture an oblique sanctuary view and an offset aisle walk. Check the floor highlights move with the camera, the crowns stay visible and the seal mount stays blank. |
| 3 | [Municipal](index.html#21), [Cathedral](index.html#00), [west arcade](index.html#37) | **ENV / ART** · The upper gallery, pier bases and shopfronts have little tonal separation. Test deeper recess shading and restrained variation in stone wear on one bay first. | Compare dawn, afternoon and a slow pan. Reject a visible repeating wear pattern or clipped shadow detail. |
| 4 | [Basin](index.html#411), [bronze](index.html#419), [night](index.html#417) | **ENV / FX** · The falling water leaves large dark gaps and the garment folds read as regular flutes. Capture the low frontal angle before retuning spray density and refining the bronze. | Compare the three tiers in motion at eye level and from above. Preserve the adjustable bearing and keep spray inside the pool. |
| 5 | [Gardens](index.html#48), [rainy approach](index.html#rain-Catedral) | **ENV / FX** · Review the crisp lawn boundaries and repeated palm crowns at walking height. Check puddle breakup while walking through the central reflection. | Capture Jardines with the latest light and fountain. Compare wet and dry motion and measure cost separately. |

These are proposals for the coordinator. ART_03 should preserve a comparable pre-optimization build. QA_03 can assign corrective work after checking the same conditions on the optimized build. No reference establishes the horn bearing or arch count. REF_02 and REF_03 remain open.

## Evidence gaps and next steps

- The façade and three arcade views come from ENV_10, the garden from ENV_11, the trumpet from ENV_12, and the altar and organ from ENV_13. Recheck these cameras under the integrated lighting. The ART_06 views of Pileta, Misti and Nave include the later lighting. The [dusk trumpet](../ENV_12/after/WebGPU/Ocaso-Trompeta.png) supplies an additional angle on the finish.
- The [historic dusk panorama](../ART_02/desktop/light-Ocaso-Apertura.png) has no equivalent close night frame. The [new composition](../ART_06/after/desktop/light-Noche-Torre%20y%20pileta.png) is the closest available subject match. Do not use a pixel comparison between them. Photograph 417 supplies no wet-weather reference.
- The dry and rainy FX_04 views are paired at the same simulated instant. Verify shelter in motion and mobile performance separately. The [FX_04 report](../FX_04/README.md) describes the reduced reflection path.
- Each entry in [index.js](index.js) has an ID, camera, mood, evidence, inspection note, limits and empty optimized capture and verdict fields. For QA_03, reserve the index before editing. Assign the row's `optimized` field a relative image path from this directory and its `verdict` field the review result and evidence or corrective card ID. Keep both fields empty until the corresponding evidence is available. Preserve all prior images.
- Run `node tools/check-photo-index.mjs` from the project root with Chrome and the project dependencies installed. The check reads the original gallery, verifies credits against the local source catalog, checks local paths and decodes every comparison at two viewport sizes. It does not verify remote license terms or judge visual accuracy.
