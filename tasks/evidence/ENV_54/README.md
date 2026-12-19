# ENV_54 • Plaza to Jerusalén

The northeast rail moves from X 74 to X 180.4. Walking east from the Cathedral arch, the controlled character can reach X 179.72. The southern X 74 exit and the other eleven boundaries are unchanged. The distant façade rows are scenery. The crossing stays closed until ENV_55.

## View review

![Return toward the Cathedral](views/final-0-west.jpg)

The [axis photograph](../../../references/mercaderes/axis.jpg) shows the tower to the right of the arch, a second arch in the distance, warm façades on the left and a darker central paving band. Both arches survive in the game. The tall peach front and the [long timber gallery](../../../references/mercaderes/timber.jpg) break up the two rows. The peach façade is flatter than the [stucco study](../../../references/mercaderes/stucco.jpg), particularly its balcony edges and projecting mouldings. The shop widths, colours and signs are provisional. The continuous flat paving and two drains preserve a clear central line. The three-metre transition at the north corner removes the 95 mm drop.

At night the small lanterns and display windows read against darker walls. The shop pools still look more regular than the [night reference](../../../references/mercaderes/night.jpg). The first block looks sparse until the planting, queues and furniture pass. The backdrop seen through the barrier is deliberately temporary. Revisit these in ENV_55 through ENV_57.

| Camera | WebGL 2 | WebGPU |
|---|---|---|
| Morning entry | [Before](views/before-0-entry.jpg) · [After](views/final-0-entry.jpg) | [Before](views/before-gpu-0-entry.jpg) · [After](views/final-gpu-0-entry.jpg) |
| Morning arch | [Before](views/before-0-arch.jpg) · [After](views/final-0-arch.jpg) | [Before](views/before-gpu-0-arch.jpg) · [After](views/final-gpu-0-arch.jpg) |
| Morning east | [Before](views/before-0-east.jpg) · [After](views/final-0-east.jpg) | [Before](views/before-gpu-0-east.jpg) · [After](views/final-gpu-0-east.jpg) |
| Morning west | [Before](views/before-0-west.jpg) · [After](views/final-0-west.jpg) | [Before](views/before-gpu-0-west.jpg) · [After](views/final-gpu-0-west.jpg) |
| Morning end | [Before](views/before-0-end.jpg) · [After](views/final-0-end.jpg) | [Before](views/before-gpu-0-end.jpg) · [After](views/final-gpu-0-end.jpg) |
| Morning back | [Before](views/before-0-back.jpg) · [After](views/final-0-back.jpg) | [Before](views/before-gpu-0-back.jpg) · [After](views/final-gpu-0-back.jpg) |
| Rainy night entry | [Before](views/before-4-entry.jpg) · [After](views/final-4-entry.jpg) | [Before](views/before-gpu-4-entry.jpg) · [After](views/final-gpu-4-entry.jpg) |
| Rainy night east | [Before](views/before-4-east.jpg) · [After](views/final-4-east.jpg) | [Before](views/before-gpu-4-east.jpg) · [After](views/final-gpu-4-east.jpg) |
| Rainy night west | [Before](views/before-4-west.jpg) · [After](views/final-4-west.jpg) | [Before](views/before-gpu-4-west.jpg) · [After](views/final-gpu-4-west.jpg) |

Baseline cameras beyond the old rail show previously inaccessible space. The closer arch view is for checking the seam. Use the west and back views for the full tower. [Capture script](views.mjs), headless Chrome, 960 × 600, low texture setting, seed 33. Use a fresh tag. WebGL 2 baseline was taken at reservation, WebGPU baseline after ANIM_09 merged. The rider is absent from these static views.

## Walking and performance

Run `node tasks/evidence/ENV_54/views.mjs walk-repeat . gpu` to enter Caminar, warm at spawn and place the player by the junction. Keyboard input drives both legs. The development hook resets the position and heading for an abrupt half turn at the far end. This intentionally stresses the return view.

[Initial run](views/walk-gpu.json) · [After preparing the Municipal arcade](views/walk-warm.json) · [Outbound](views/walk-warm-out.jpg) · [Return](views/walk-warm-return.jpg)

WebGPU frame intervals in the repeated run peaked at 16.8 ms outbound and 16.8 ms inbound. The worst interval during the turn fell from 183.3 to 49.9 ms. The warmup prepares one arcade batch per frame. No phone measurement. This single run cannot establish a device-wide performance guarantee.

A separate synthetic camera sweep outside Caminar skipped its warmup. Reversing that camera produced a 366.6 ms peak on the old and new maps. The first synthetic WebGPU sweep also logged four Three.js TSL stack messages. Repeating the sweep with draw instrumentation did not reproduce them. Keep the cold camera path distinct from the player measurements.

## Combined build

Both headless renderers completed nine matched views without console errors. Median daylight draws increased from 37 to 41 at the entrance and 23 to 28 facing east mid-block. Static intervals peaked at 16.8 ms across the final views. The rain switch peaked at 33.4 ms on both renderers.

Against 8f56d4d the production build stayed at 31 files and grew from 27,287,804 to 27,295,078 bytes. JavaScript compressed at gzip level 6 grew from 431,009 to 434,313 bytes. No new downloads.

The focused Mercaderes tests passed 4/4. One full run stalled in the sunrise material test. That test passed alone and a fresh npm test run passed 511/511.
