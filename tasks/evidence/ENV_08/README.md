# Cathedral interior · 14 December 2026

Select **Ingreso** in the plaza. Move the slider from left to right to cross the central steps, pass through the doors and turn down the aisle. Move it back to retrace the route facing the organ, or drag the canvas to look around at a stop. **Nave**, **Altar** and **Órgano** are stationary inspection views.

| Local reference | Desktop render |
| --- | --- |
| [616 · nave](../../../references/616.jpg) | [Vault ribs, capitals, lamps, tiled aisle and pews](desktop/plaza-Nave.png) |
| [62 · sanctuary](../../../references/62.jpg) | [Raised altar, candles, choir stalls and radial ribs](desktop/plaza-Altar.png) |
| [54 · organ](../../../references/54.jpg) | [Three crowned pipe groups with gilded figures](desktop/plaza-Órgano.png) |

[Central entrance](desktop/plaza-Ingreso.png) · [Façade](desktop/plaza-Pórtico.png) · [Compact review](compact/)

## Geometry and handoff

The front wall has three physical openings and inward-folded leaves. The tour uses the same surveyed façade transform as the building. The central crossing is clear of pews. The camera rises gradually over the steps and keeps the same renderer and exposure throughout. Only the central portal has a guided route. Movement and collision systems are still pending.

The interior is an architectural study. Its depth, bay spacing, furniture, ornament, placement of the altar at positive local X and organ at negative local X are estimates. The figures are simplified. The decorative wall panels are invented. Do not use these dimensions or counts for puzzle answers. Finish stone, timber and metal surfaces and review against local photography before photorealism approval.

ART_02 should adapt the fixed vertex lighting in `src/nave.ts` to scene time. STORY_05 can attach the mark to the empty `Organ seal` group. Its local +Z points down the aisle from the blank mount beneath the central pipes. Keep the church free of combat.

## Verification

Run `npm test` and `QA_DIR=/tmp/aqp-review node tools/capture.mjs` from the project root after the production build. The route test samples the steps and turn in both directions and compares canvas images at 25%, 35%, 45% and 75%. The fallback check opens Ingreso and moves to the organ in portrait WebGL 2. The capture harness records 29 main views and five material studies twice per size. See [desktop](desktop/run2.json) and [compact](compact/run2.json) for hashes.
