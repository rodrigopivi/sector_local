# Skyline survey • 14 December 2026

![Plan showing viewing rays](sightlines.svg)

[Opening plan](sightlines.svg) · [Photo 033](../../../references/033.jpg) · [Model coordinates](../../../assets/terrain/peaks.json) · [Source tile](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S17_00_W072_00_DEM/Copernicus_DSM_COG_10_S17_00_W072_00_DEM.tif)

The shaded sector is the approximate horizontal frame at 16:9. Dashed lines are directions from the plaza, truncated to fit the plan. The Pichu Pichu ray lies outside that frame. A and H are proposed camera positions. No field observations or photo metadata establish the exact camera for 033.

| Left to right looking northeast | True bearing | Model range | Elevation above horizontal | Surface maximum |
| --- | ---: | ---: | ---: | ---: |
| Chachani | 001.36° | 22.56 km | 9.40° | 6,075 m |
| Misti | 049.93° | 17.61 km | 11.16° | 5,815 m |
| Pichu Pichu | 098.49° | 32.32 km | 5.85° | 5,654 m |

Use REF_01's local −Z at 020° true. Bearings are estimates based on a local tangent plane. The vertical angles use the plaza surface estimate of 2,340 m plus 1.65 m. Curvature and refraction are omitted.

- **A, opening** at (0, 1.65, 54), 028° true. Misti's ray reaches local X +72.3 m at Z −72 m, beyond the façade's eastern end at X +52.2. Chachani crosses X −42.4 at the other end. Allow buildings and palms to occlude the lower slopes.
- **H, elevated comparison** at (−54, 8.55, 32), 048° true. Misti's ray crosses X +6.1 at the Cathedral, between the two modeled tower axes near −20 and +32. The estimated height of this ray there is 32 m, above the central pediment. This reproduces the relationship in photo 033 without moving the mountain. The original G is farther east and can overlap a tower.
- Pichu Pichu is low enough to disappear behind the Flores roof from most ground-level positions. Inspect from the west gallery.

[Smithsonian Chachani](https://volcano.si.edu/volcano.cfm?vn=354007), [El Misti](https://volcano.si.edu/volcano.cfm?vn=354010) and [Pichu Pichu](https://en.wikipedia.org/wiki/Pichu_Pichu) locate the search areas. For each, tools/terrain.py finds the highest sampled cell within ±60 grid posts per axis. These DSM values can differ from published summit elevations and crater coordinates. The model follows the sampled ridgeline.

Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
