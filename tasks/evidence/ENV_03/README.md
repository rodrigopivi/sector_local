# Cathedral exterior • ENV_03

The detailed model is part of the main plaza. The separate sunrise study preserves the approved A1 material test. Use the four new camera choices to inspect the building.

| Reference | Browser capture | Comparison |
| --- | --- | --- |
| ![East approach](../../../references/00.jpg) | ![Fachada](desktop/plaza-Fachada.png) | Both crosses clear the frame. The nearer tower overlaps the right bays and the projecting colonnade closes the end arch. |
| ![West approach](../../../references/12.jpg) | ![Campanario](desktop/plaza-Campanario.png) | The nearer bell opening, clock, oval recess and street arch are visible from the opposite end. The surroundings still use blockout geometry. |
| ![Gallery angle](../../../references/14.jpg) | ![Vista alta](desktop/plaza-Vista%20alta.png) | The paired towers bracket the central pediment with two upper window bays per side between the pediment and tower. The camera is an estimated elevated viewpoint. |

[Entrance detail](desktop/plaza-Pórtico.png) · [Front elevation across the gardens](desktop/plaza-Catedral.png) · [Opening](desktop/plaza-Apertura.png)

The REF_01 front segment is 92.43 m. The model uses 52 m between tower axes (56% of that segment), a 19.65 m cornice and crosses reaching 49.53 m. The central arch spans 4.82 m with the spring line at 6.63 m. The spacing and heights are visual estimates. The photographs have different perspectives and cannot establish exact measurements. The recessed entry panels are closed geometry pending ENV_08. Capitals, ironwork, clock faces and carvings are simplified.

The columns, arches, clocks and tower profiles stay visible at all distances. Minor fittings and grille details fade smoothly from 40 to 80 m perpendicular to the façade. Stone textures use mipmaps. ART_03 still needs to measure the full plaza on hardware. The fixed views cover the near and far endpoints. Free walking and collision testing belong to CORE_03.

On 2026-12-14, npm test passed the three browser suites, including a forced WebGL 2 portrait view. Limiting instanced batches to 256 fixed a 16 KiB uniform-block failure. The final capture run matched 34 PNG pairs at 1280 × 720 and 800 × 450. Each preset includes both run logs. Reproduce via npm run qa.
