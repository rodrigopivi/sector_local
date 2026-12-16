# ENV_29 • Cathedral ironwork and corner sidewalks

16 December 2026 · [Passage reference 1](../../../references/pasaje/README.md) · [Supplied side arch photo](https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROgNqtsgM2VFvNqpEHY7cPke9wxDZ_YCqCbmvhD1lhdw&s)

## Matched views

Dry Amanecer at 1280 × 720, High, identical player position and direction in the default chase camera. The first two columns use WebGPU. The last shows the WebGL 2 fallback.

| View | ENV_28 | ENV_29 | WebGL 2 |
| --- | --- | --- | --- |
| Santa Catalina passage entrance | [Before](before/webgpu-west.jpg) | [After](webgpu-west.jpg) | [After](webgl2-west.jpg) |
| San Francisco passage entrance | [Before](before/webgpu-east.jpg) | [After](webgpu-east.jpg) | [After](webgl2-east.jpg) |
| West side arch | [Before](before/webgpu-left.jpg) | [After](webgpu-left.jpg) | [After](webgl2-left.jpg) |
| East side arch | [Before](before/webgpu-right.jpg) | [After](webgpu-right.jpg) | [After](webgl2-right.jpg) |
| West corner | [Before](before/webgpu-santa.jpg) | [After](webgpu-santa.jpg) | [After](webgl2-santa.jpg) |
| East corner | [Before](before/webgpu-francisco.jpg) | [After](webgpu-francisco.jpg) | [After](webgl2-francisco.jpg) |

The [passage at night](webgpu-east-night.jpg) now has a clear view down the lantern row. Like the daylight photo, each gate has a narrow fixed grille against the wall and open leaves tucked inside. The 8.5 m entrance allows 0.78 m of fixed ironwork at either side, leaving 6.94 m between hinge axes. A pair of folded sections per leaf keeps the first restaurant doors clear. The opposite half, dimensions, hardware and folds are inferred from a partial view. The gates stay open.

The [closed side gate at night](webgpu-arch-night.jpg) silhouettes the bars against the illuminated façade. The arch itself is cooler and dimmer than in the supplied night photo. The openings above the gates remain clear. Both sidewalks now turn across the former cobblestone gaps into the higher forecourt, including the space around the piers. The geometry follows the existing game footprint. No new measurements were taken on site.

## Checks

The mesh test checks the closed rails and clear space above them, plus all three plaza entries. Movement tests approach the low gates from both faces with a sprint jump, follow each sidewalk and cross both returns. Passage checks cover folded leaf direction, physical leaf contact, entrance span, every shop door axis and the full centre route.

Run `node tasks/evidence/ENV_29/review.mjs` from the project root to reproduce the current views and crossings in `qa-output/ENV_29/review/`. The baseline views were recorded before the geometry change. Hooks place the camera and the start of each route. The traversal uses keyboard input from Santa Catalina and emulated touch from San Francisco, with a jump, a label check and a return to the plaza. Touch uses WebGL 2 Low, 844 × 390 and reduced motion.

Production entry size grew from 1,027,650 to 1,029,268 bytes (+1,618). No external runtime assets were added. Headless Chrome measurements cover the whole scene during the crossing. Draw calls are snapshots. Physical hardware remains unverified.

| Renderer | Frames | Mean ms | P95 ms | CPU mean ms | Draws | Errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [webgpu](webgpu.json) | 240 | 16.66 | 17.60 | 3.67 | 211 | 0 |
| [webgl2](webgl2.json) | 240 | 16.67 | 17.40 | 3.25 | 211 | 0 |
| [touch](touch.json) | 240 | 33.34 | 34.40 | 5.53 | 316 | 0 |
