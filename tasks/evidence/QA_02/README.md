# A1 visual review • 14 December 2026

The review covers the material and modeling approach for A2. All study views are taken at 1.65 m eye height. The photo viewpoints and weather differ from the rendered morning. Compare the architectural relationships, not exact pixel positions or brightness.

| Reference | Before | Revised |
| --- | --- | --- |
| ![San Agustín](../../../references/30.jpg) | ![First arcade](../QA_01/desktop/study-Portal.png) | ![Arcade](desktop/study-Portal.png) |
| ![Gallery](../../../references/24.jpg) | ![First gallery](../QA_01/desktop/study-Galería.png) | ![Gallery](desktop/study-Galería.png) |
| ![Cathedral](../../../references/00.jpg) | ![First entrance](../QA_01/desktop/study-Fachada.png) | ![Entrance](desktop/study-Fachada.png) |

## What changed

- **Profile and scale.** The 99.1 m west frontage divided into 15 provisional bays gives a 6.61 m pitch. The 1.10 m pier leaves a 5.51 m clear opening. Retain the semicircular intrados and separate voussoirs. Added impost moldings, consoles and finials to interrupt the flat balcony line. The count remains adjustable pending REF_03.
- **Gallery.** Reversed the view so the openings fall to the right as in 24. Replaced the flat soffit between ribs with a curved vault intersecting the street openings. Added tapered lamp housings and paving joints. The gallery still needs more varied shops and period ironwork in ENV_04.
- **Façade.** The first study had blank space between plain cylinders. Added high windows with pediments, stepped capitals and staggered courses. Compare only the entrance detail here. ENV_03 owns tower openings, full elevation, carving and individual door proportions.
- **Shadows.** Morning sun makes longer and stronger shadows than the diffuse reference light. Increased PCF radius from 2 to 3.5 and raised sky fill for more readable shade. Fixed contact patches remain appropriate only on stationary surfaces.
- **Repetition.** The [close view](desktop/study-Piedra.png) retains visible pores. Per-block grain offsets and tint variation replace the regular pattern of darker arch wedges. The [wide view](desktop/study-Conjunto.png) shows new storefront variants. Repeat patterns in cobbles and identical upper doors are still visible. Avoid copying a single shop throughout A2.

## Plaza footprint review

| Side | Photo | Eye-level frame | A2 follow-up |
| --- | --- | --- | --- |
| Cathedral | [14](../../../references/14.jpg) | [From Flores](desktop/plaza-Flores.png) and [center](desktop/plaza-Catedral.png) | Keep the long façade and clear forecourt. Test tower spacing with the elevated skyline in REF_04. |
| San Agustín | [37](../../../references/37.jpg) | [West](desktop/plaza-San%20Agustín.png) | Colonnade leads toward the Cathedral. Preserve the street gap and deepen the shaded gallery. |
| Flores | [10](../../../references/10.jpg) | [East](desktop/plaza-Esquina.png) | Both arcaded levels read. Check curb height and individual shop spans. |
| Municipalidad | [21](../../../references/21.jpg) | [South](desktop/plaza-Municipalidad.png) | Upper rail line reads through the palms. Add roof ornaments and flag in ENV_04. |

## Settings for reuse

Use 1 m sillar and 2 m cobble repeats, sRGB base color and linear OpenGL normal and ARM maps. Use ACES exposure 0.86, Kiara dawn environment intensity 0.075, hemisphere intensity 0.83 and warm directional light #ffdfb8 at 3.15 from local (−18, 9, 14). PCF shadow map 2048², radius 3.5, normal bias 0.016. These are art-direction settings for the sample. The full plaza needs its own shadow coverage and performance measurements.

Run `npm run qa` for fresh captures. Historical paired runs are in [desktop](desktop/) and [compact](compact/). QA_01 preserves the earlier images.
