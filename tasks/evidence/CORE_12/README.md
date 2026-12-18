# CORE_12 • First walk from spawn

18 December 2026. Chrome headless, 1280 × 720, production build, low texture setting, dawn. A fresh browser enters play at (0, 35), waits for residents, holds S to Z 39.7, then D through the X 48 district boundary to X 51. Results include 400 ms after releasing D.

The earlier [CORE_11 trace](../CORE_11/final-gl.json) showed a 183 ms WebGL hitch at Z 36. The delay varies. In this session one [baseline](before-gl.json) had no long frames. Counting linkProgram calls gives a more repeatable signal than a single maximum frame time. The [instrumented baseline](links-before-gl.json) linked one program at Z 36.00 and two at Z 38.09. Per-object profiling identified recessed San Agustín stair signs and the first Calle Moral car's lights and contact shadow. Preparing just the signs [still left an 83 ms gap](after-gl.json) at Z 37.94.

The same preparation queue now submits one plaque batch or vehicle part per frame before the district. The car returns to its original visibility before each asynchronous wait. Geometry, shading, traffic simulation, normal culling and the street visibility threshold are unchanged.

| Walk | Programs linked during movement | Maximum frame interval | Peak CPU | Median draws |
| --- | --- | --- | --- | --- |
| [WebGL 2 before](links-before-gl.json) | 3 | 50 ms | 52.8 ms | 538 |
| [WebGL 2 after](final-gl.json) | 0 | 16.8 ms | 18.5 ms | 538 |
| [WebGPU before](before-gpu.json) | n/a | 16.8 ms | 19.7 ms | 538 |
| [WebGPU after](final-gpu.json) | n/a | 16.8 ms | 19.6 ms | 538 |

The compressed entry grew from 364.83 to 365.02 kB. Initial scene loading still has long frames. These results cover the tested route after residents load. Immediate input, different routes and physical phones can behave differently.

Run after npm run build. Use a fresh tag for each report. VERIFY checks the WebGL link count. Omit it for a baseline. BUILD_DIR can select another build.

```sh
mkdir -p qa-output/CORE_12
VERIFY=1 node tasks/evidence/CORE_12/check.mjs repeat gl gpu
```
