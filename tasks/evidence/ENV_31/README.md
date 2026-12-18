# ENV_31 • Arcade ends and Cathedral loop

Matched to the six user screenshots of December 17 and the separately reported rear door. These are reconstructed camera angles. The checkerboard patches disappear from the end pilasters in the matched stills. The restaurant return reads as a continuous wall, the side plinth has a clean edge and the projecting column bases now bear on common stone footings down to the paving. The rear door remains closed.

## Camera motion

Each number links to a still. Counts sum large green-channel changes (over 30/255) across eleven successive frame pairs in the central 960 × 490 pixels. Each frame moves the camera sideways 0.15 mm. Headless Chrome, 1280 × 720, High, dry dawn, settled tour with the walking near plane of 18 cm. Counts include ordinary edge motion and shading, so a low value cannot prove all flashing is gone.

| View | WebGPU before | WebGPU after | WebGL 2 before | WebGL 2 after |
|---|---:|---:|---:|---:|
| San Agustín | [44420](before/webgpu-corner.jpg) | [3697](final/webgpu-corner.jpg) | [43976](before/webgl2-corner.jpg) | [3689](final/webgl2-corner.jpg) |
| Flores | [85631](before/webgpu-flores.jpg) | [2124](final/webgpu-flores.jpg) | [221216](before/webgl2-flores.jpg) | [2118](final/webgl2-flores.jpg) |
| Municipalidad | [160048](before/webgpu-municipal.jpg) | [2581](final/webgpu-municipal.jpg) | [133333](before/webgl2-municipal.jpg) | [2584](final/webgl2-municipal.jpg) |
| Shop header | [824](before/webgpu-header.jpg) | [820](final/webgpu-header.jpg) | [823](before/webgl2-header.jpg) | [821](final/webgl2-header.jpg) |
| Restaurant end | [15723](before/webgpu-restaurant.jpg) | [2319](final/webgpu-restaurant.jpg) | [10901](before/webgl2-restaurant.jpg) | [2227](final/webgl2-restaurant.jpg) |
| Side plinth | [8174](before/webgpu-base.jpg) | [397](final/webgpu-base.jpg) | [8743](before/webgl2-base.jpg) | [395](final/webgl2-base.jpg) |
| Rear door | [1813](before/webgpu-door.jpg) | [449](final/webgpu-door.jpg) | [1635](before/webgl2-door.jpg) | [452](final/webgl2-door.jpg) |
| Column bases | [479](before/webgpu-columns.jpg) | [470](final/webgpu-columns.jpg) | [480](before/webgl2-columns.jpg) | [472](final/webgl2-columns.jpg) |

The header end was flush with the side of a stone return. The end is now recessed, and a ray checks the exact joint. This particular oblique view did not reproduce a large flashing patch at the header. The column repair addresses a visible gap, so compare the stills there.

## Geometry and cost

All three new cases in `tests/facades.test.mjs` failed on 08e5daf and pass after the change. They cover both ends of all three arcades, the door and corners of the passage and the 16 transverse arch columns. A supplementary 40 × 24 first-hit ray grid in San Agustín found 38 coincident samples before and zero after at the end, and zero in both header views. The grid tests the arcade mesh alone.

| San Agustín | Frame ms | CPU ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|
| WebGPU | 16.67 → 16.66 | 2.85 → 1.54 | 42 → 42 | 294836 → 294836 |
| WebGL 2 | 16.67 → 16.68 | 2.30 → 2.30 | 42 → 42 | 294836 → 294836 |

These are short headless samples, subject to timing noise. No physical phone test. Production entry JavaScript grew from 1,062,318 to 1,062,688 bytes uncompressed (+370). No new runtime assets.

## Reproduce

Run `RUN=final node tasks/evidence/ENV_31/review.mjs` and `node tasks/evidence/ENV_31/scan.mjs` from the repository root. For comparison copy those scripts into a checkout of 08e5daf with dependencies installed and use `RUN=before`. Browser output goes into `qa-output/ENV_31/`. Run `node --test tests/facades.test.mjs` for the joint checks.
