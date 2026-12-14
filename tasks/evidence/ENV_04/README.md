# Portales review • 14 December 2026

| Reference | Main plaza | Notes |
| --- | --- | --- |
| ![Flores](../../../references/10.jpg) | ![Calle Flores](desktop/plaza-Calle%20Flores.png) | The arcade runs toward the municipal frontage. The projected lamp brackets and curb follow the street edge. The early sun leaves this side in shade. |
| ![Upper gallery](../../../references/20.jpg) | ![Galería municipal](desktop/plaza-Galería%20municipal.png) | Upper gallery has benches on both sides, tiled paving, lamps and planters. Reduced shrub height to open the bench sightline. |
| ![Roof](../../../references/21.jpg) | ![Bandera](desktop/plaza-Bandera.png) | Added roof finials and a static red-white-red flag. The crest and fine molding remain simplified. |
| ![West side](../../../references/37.jpg) | ![San Agustín](desktop/plaza-San%20Agustín.png) | The west colonnade frames the approach to the Cathedral. The scene uses brighter sunlight than this photograph. |
| ![Vaults](../../../references/24.jpg) | ![Bóvedas](desktop/plaza-Bóvedas.png) | Pendant lanterns, intersecting vaults and shop grilles line the gallery. |

Each run uses the REF_01 edge length and orientation. The local end pier axes sit at ± half the frontage length. The provisional 15 bays per side are layout inputs only. REF_03 must establish the west count before STORY_04. Upper and lower openings share centerlines. Shops are generic closed fronts. Physical traversal and collision come later.

The layout tests exercise counts 12, 14, 15, 16, 18 and 20 on all three frontages. Each check fixes the two end axes and compares opening edges with adjacent pier faces. The first and last half-piers project past the axes. Run `npm test` for the layout and browser tests and `npm run qa` for reproducibility. The desktop and compact folders include both capture logs.
