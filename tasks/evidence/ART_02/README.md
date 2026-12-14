# Lighting study · 14 December 2026

The buttons above the camera controls affect the current view. Test **Ingreso** at each setting to cross the central portal. The separate **Estudio →** link still opens the material sample.

| Light | Plaza | Stone at entrance | Nave | Organ |
| --- | --- | --- | --- | --- |
| Sunrise | [Wide](desktop/plaza-Apertura.png) | [Portal](desktop/plaza-Pórtico.png) | [Aisle](desktop/plaza-Nave.png) | [Pipes](desktop/plaza-Órgano.png) |
| Afternoon | [Wide](desktop/light-Tarde-Apertura.png) | [Portal](desktop/light-Tarde-Pórtico.png) | [Aisle](desktop/light-Tarde-Nave.png) | [Pipes](desktop/light-Tarde-Órgano.png) |
| Dusk | [Wide](desktop/light-Ocaso-Apertura.png) | [Portal](desktop/light-Ocaso-Pórtico.png) | [Aisle](desktop/light-Ocaso-Nave.png) | [Pipes](desktop/light-Ocaso-Órgano.png) |
| Eruption | [Wide](desktop/light-Erupción-Apertura.png) | [Portal](desktop/light-Erupción-Pórtico.png) | [Aisle](desktop/light-Erupción-Nave.png) | [Pipes](desktop/light-Erupción-Órgano.png) |

## Rendering choices

One scene uses the existing Kiara dawn HDRI for indirect light, a procedural sky, three fading shadow cascades out to 185 m, half-resolution GTAO reconstructed from depth, restrained bloom and distance fog. The sky, ridge tint, sun, sky fill, lamps, entrance lights and interior change together. The sun direction is fixed for stable shadows. These are art-directed lighting states. Solar position is approximate. The nave retains its baked light pools with a changing tint. The Cathedral uplights are an art direction choice. No new survey measurements are implied.

The time control eases across adjacent states in 1.5 seconds each at normal frame rates. A new choice starts from the current blend. Reduced motion selects the endpoint immediately. Water animation can reuse the shadow maps. Moving the camera refreshes the cascade bounds and transforms before rendering.

## Verification and limits

Run `npm test` for the live transition, indoor return path, WebGPU checks and forced WebGL 2 portrait route. Run `QA_DIR=/tmp/aqp-light npm run qa` for stills. The capture waits for lighting and camera changes separately. Compare [desktop](desktop/run2.json) and [compact](compact/run2.json) reports. During development, an extra stationary render corrected stale postprocessing frames when time was frozen. A subsequent full run matched 91 of 92 pairs exactly. Desktop Vista alta had 14 RGB channel differences of 1 out of 255. A separate repeat differed at Pileta. The cause of this intermittent variation is unconfirmed. The final version shares one environment texture and waits for the initial water and resize callbacks before sampling. Exact hashes remain enabled.

The plaza and fountain share the same local HDRI. Water and bronze reflection strengths follow the environment intensity. Postprocessing uses a single-sample scene target because the depth reconstruction shader cannot sample multisampled depth on WebGPU. Check thin metalwork, mobile performance and the cost of the three 1536-square maps in ART_03. Deep shade remains under the arcades at dusk. Weather, ash, ground damage and the full eruption are separate work.

## Final run

All 12 tests passed. The 32 lighting comparisons matched exactly across four moods, four positions and two viewport sizes. The broader capture command exited with an error because 91 of 92 pairs matched. Compare [Municipalidad run 1](desktop/plaza-Municipalidad.png) and [run 2](desktop/plaza-Municipalidad-mismatch.png). The decoded 1280 × 720 images differ in 90 RGB channel values by at most 7 out of 255. Keep this case for the ART_03 baseline. No comparison thresholds were relaxed.
