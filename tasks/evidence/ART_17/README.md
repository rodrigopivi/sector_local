# ART_17 · Families on the garden paths

17 December 2026 · [Workshop and asset sources](../../../src/residents/README.md) · [New portrait prompts and seeds](faces.json)

Two fictional schoolchildren aged nine and ten walk with separate adults. Each uses a MakeHuman child mesh, a distinct face and a backpack. They follow beside the adult or fall behind on bends and evacuate together. Two women on the east and west paths push strollers with rolling wheels, folding-style hoods and blankets. The covered passenger is a static detail. Hands reach the bar with a two-link arm pose. Fingers remain open.

## Matched views

| Camera | 3750ffe | ART_17 |
| --- | --- | --- |
| South-east path, WebGPU | [Before](before/webgpu-boy.jpg) | [Schoolboy and companion](final/webgpu-boy.jpg) |
| West path, WebGL 2 | [Before](before/webgl2-girl.jpg) | [Schoolgirl and companion](final/webgl2-girl.jpg) |
| East path, WebGPU | [Before](before/webgpu-live.jpg) | [Teal stroller in motion](final/webgpu-live.jpg) |
| West path, WebGL 2 | [Before](before/webgl2-west.jpg) | [Burgundy stroller](final/webgl2-west.jpg) |
| North path, WebGPU | [Before](before/webgpu-clothes.jpg) | [Striped jersey](final/webgpu-clothes.jpg) |
| Emulated touch | [Before](before/touch-boy.jpg) | [Family](final/touch-boy.jpg) |

The children have larger heads relative to their torsos and shorter strides than the adults. Both bags are easier to see from behind in the [workshop](studio/pack.jpg). Compare the [child close-up](studio/boy.jpg), [stripes](studio/bands.jpg) and [scarf](studio/scarf.jpg). The patterns use previously free space in the clothes atlas. The scarf and bag follow the chest rigidly. Strollers pivot with the adult, so the front wheels can slide sideways during a tight turn. The interface partially obscures the wheels on narrow screens.

## Verification

Run `RUN=final node tasks/evidence/ART_17/review.mjs` from the project root. Copy the script to the baseline and use RUN=before for comparison. The tour holds people still for reference shots. The live view starts motion before a 90-frame sample. Desktop uses 1280 × 720 High at dawn and touch uses 844 × 390 WebGL 2 Low with reduced motion. All are headless Chrome results. For the workshop run `node tasks/evidence/ART_17/studio.mjs` with Vite on port 5176.

| Live view | Mean frame ms | Mean CPU ms | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: |
| WebGPU [before](before/webgpu.json) · [after](final/webgpu.json) | 16.64 → 16.66 | 1.70 → 2.49 | 68 → 71 | 669,104 → 680,762 |
| WebGL 2 [before](before/webgl2.json) · [after](final/webgl2.json) | 16.67 → 16.68 | 1.65 → 2.64 | 68 → 71 | 669,104 → 680,762 |
| Touch [before](before/touch.json) · [after](final/touch.json) | 33.33 → 33.37 | 2.11 → 5.05 | 68 → 69 | 681,404 → 684,078 |

Draw counts depend on who is visible. The higher CPU samples warrant a physical phone check. The production entry grew by 10,557 bytes and the three streamed files grew by 248,666 bytes combined. Atlas dimensions are unchanged.

The pedestrian suite covers three minutes of movement each at 30 and 60 Hz, walker clearance along the wheelbase, grip placement, child proximity, evacuation, restoration, disposal and tour stillness. The simulation uses personal space and yielding. There is no rigid-body collision with the player.
