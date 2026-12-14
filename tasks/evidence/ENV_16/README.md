# Arcade finish · 14 December 2026

[Open the comparison gallery](index.html) · [Reference credits](../../../references/README.md) · [Photo review](../QA_11/README.md)

The starting build is 2847664. A single San Agustín bay received the first shadow gradient. Inspect that intermediate WebGPU view at [dawn](pilot/Amanecer-Portal.png), [afternoon](pilot/Tarde-Portal.png) and [night](pilot/Noche-Portal.png). The arch reveals became clearer, but the door almost disappeared at night. The final build adds lantern bounce on the shopfronts and preserves the existing lantern locations.

## Review

- **San Agustín, 30 and 37.** Drag across the capitals, window returns and foot of the pier. The three pan frames turn right in 0.1 radian steps. The darker lower courses carry a continuous pattern across stations. The same stepped profile still repeats. Earlier paving streaks and grain on the glazing were corrected. The iron rings, handles and door panel designs are interpretations.
- **Municipal, 20 and 21.** Upper openings appear darker behind the railing. The two rows of benches cast soft contact shadows on the paving. The plants and bench supports still look simpler than the photo. The actual floor in 20 also reflects more light toward the far opening.
- **Flores, 10 and vault detail, 24.** The projecting lanterns remain distinct from the shop recesses in afternoon shade. Photo 24 shows the municipal vaults, so use it for the rhythm of light across the ribs only. The Bóvedas camera is inside San Agustín.
- Bay counts remain configurable and unresolved. The shading approximates occlusion from the local profile and does not track moving objects. No storefront names or puzzle values were inferred.

## Reproduction and cost

Run `npm test`, then `node tools/check-streets.mjs --arcade`. Output defaults to `qa-output/ENV_16` unless ARCADE_DIR is set. Chrome runs the production build with reduced motion at 1280 × 720, device scale 1. The existing crossing camera hook supplies the bay view in dry weather. Each run includes 12 timed positions and three additional pan frames per renderer. The first three callbacks at each position are discarded, then twelve are sampled. Each route.json preserves production hashes, transfer entries, errors and timing samples. These headless medians of view medians describe animation callbacks and frame intervals. Physical GPU performance remains unverified.

| Renderer | CPU before → after (ms) | Frame interval before → after (ms) |
| --- | --- | --- |
| WebGPU | 4.00 → 3.75 | 49.90 → 49.95 |
| WebGL 2 | 3.35 → 3.50 | 49.90 → 49.85 |

Draw counts stayed unchanged at 36–74 per view. Canvas-ready transfer increased from 26,454,550 to 26,455,764 bytes on both renderers. The new procedural grain uses a shared 256 × 256 single-channel texture with mipmaps. Added geometry and shader work still need hardware profiling in ART_03.
