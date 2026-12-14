# Cathedral and portales · 14 December 2026

[Photo and render comparison](index.html) · [Reference credits](../../../references/README.md)

The gallery shows eight paired views and five new inspection cameras. Select the renderer and open an image at full resolution. Matching names use the same camera, lighting and viewport across builds.

| Reference | Inspection | Result and limits |
| --- | --- | --- |
| 00, 12, 14 | Fachada, Campanario, Pórtico, Torre | Carved capitals, deeper moldings, layered pediments and clock surrounds cast relief shadows. The tower openings show suspended bells. Compare the east return from Fachada and the west return from Arco oeste. Side elevations are an interpretation of the frontage. |
| 10 | Calle Flores | Recesses extend behind the shutter frames. Courses, projecting brackets and iron lanterns remain visible along the curb. The sun angle differs from the photograph. |
| 20, 21 | Galería municipal, Bandera | Rounded upper columns and iron balcony details frame the upper walkway. Folds are static, with a simplified procedural shield. |
| 24, 30, 37 | Bóvedas, Soportales, San Agustín | The arcades retain sightlines along the galleries and toward the Cathedral. Photo 24 shows the municipal arcade and informs the rhythm of the west walkway. Three generic shop variants still repeat. No real business signs are inferred. |

The new Puerta oeste and Puerta este views face the two lateral portals. Ingreso covers the central approach. All are visual studies in the same scene. The distant cross streets still end at simplified background blocks. The photographs establish visual direction. No scan, verified west arch count or field dimensions were available.

## Geometry and browser checks

Run `npm test`. All 15 tests passed. The new [mesh test](../../../tests/architecture.test.mjs) casts rays in both directions at three heights and three offsets through each entrance. It also samples both lateral arches, each lower bay and the centerlines of both gallery levels on the three modeled fronts. These samples check clearance before player collision work. The separate layout tests cover 12, 14, 15, 16, 18 and 20 bays independently of the provisional modeled count.

Run `npm run build`, then `ARCHITECTURE=1 MATERIAL_DIR=/tmp/aqp-architecture node tools/material-route.mjs`. Run `node tools/check-material-viewer.mjs` for the gallery. Both 390 and 1280 pixel layouts passed. The 26 revised frames cover 13 poses on two backends. The existing exact-image drift investigation remains in QA_09.

## Headless route

Chrome 159, 1280 × 720, DPR 1. Median of the eight shared view medians. Each stop skips three drawn frames and samples twelve. Intervals reflect the throttled animation loop. CPU callback duration includes instrumented command submission. Use ART_03 for device and GPU measurements.

| Backend | Build | Transfer bytes | Callback ms | Interval ms |
| --- | --- | ---: | ---: | ---: |
| WebGPU | [Before](before/WebGPU/route.json) | 26,441,847 | 3.80 | 49.95 |
| WebGPU | [After](after/WebGPU/route.json) | 26,444,210 | 3.70 | 49.50 |
| WebGL 2 | [Before](before/WebGL2/route.json) | 26,441,847 | 4.40 | 49.80 |
| WebGL 2 | [After](after/WebGL2/route.json) | 26,444,210 | 3.85 | 49.35 |

All eight matching poses kept their original draw counts of 78, 66, 39, 77, 75, 53, 63 and 70. Geometry complexity increased within existing batches. The build grew from 28,498,759 to 28,504,466 bytes. The new 768 × 512 flag map is generated in memory. The source photographs stay outside the build.
