# CORE_16 • First walk from the guided tour

The real Caminar button spent 45.4 ms on WebGL 2 and 44.8 ms on WebGPU constructing the protagonist. The character now builds once at walk setup. During the tour the renderer prepares its meshes one at a time, including the skinned leg in each cascade. A diagnostic trace of WebGL pipeline creation found three cold ShadowMaterial entries for that skin after color-only preparation and none after including the shadow passes.

The character is attached only during synchronous compile submission. The scene, camera layers, render target and shadow material are restored before awaiting the driver. If walking starts early, the next submission sees the attached actor and stops. Direct play bypasses this queue.

## Measurements

Headless Chrome, 960 × 600, seed 33, Amanecer, low paving, local Vite. Milliseconds, one first switch and one repeat per page. Each pair gives synchronous toggle time / longest animation callback gap. The latter includes other work on the page and is only a proxy for presentation latency. It spans the toggle through 450 ms after refresh. CORE_15 used a different placement hook.

| Entry | Original 3b477ff | Final |
|---|---:|---:|
| WebGL 2 first Caminar | 48.0 / 110.6 | 2.3 / 41.1 |
| WebGL 2 repeat | 0.8 / 22.1 | 0.7 / 19.8 |
| WebGPU first Caminar | 46.8 / 76.5 | 2.0 / 40.6 |
| WebGPU repeat | 0.7 / 23.7 | 0.8 / 22.0 |
| WebGL 2 direct play | 211.4 / 228.6 | 620.4 / 633.7 |
| WebGPU direct play | 137.2 / 153.2 | 122.1 / 140.3 |

Direct play includes a synchronous first render during loading. Its toggle timer excludes character construction in the new build. WebGL 2 finished that render at 3.07 s from navigation in the original sample and 3.61 s in the final sample. WebGPU finished at 2.59 s and 2.65 s. Re-entering from the tour after direct play took under 1 ms with gaps under 20 ms.

Repeating the original WebGL source through Vite (confirm-gl) gave a direct peak gap of 550 ms and render completion at 3.31 s. The original first Caminar gap in that run was 322 ms. Startup varies substantially and the final direct WebGL sample was slower than both original samples.

The early-click variant triggers Caminar on the first frame of preparation. This initially reproduced a WebGPU setPipeline exception. The renderer now holds the last complete frame until the outstanding submission resolves, then redraws with updated shadows. Both early tests passed with movement and return to tour. The early peak gaps were 29 ms on WebGL 2 and **250 ms on WebGPU**. The button handler can finish before the character appears.

Tour-only visits now pay for the character geometry and 1024² texture up front. A fast click can still encounter cold shaders. The settled switch can still miss frames at 60 Hz. These are small headless samples without physical phone measurements.

## Visual and interaction checks

Compare the walking spawn facing the Cathedral on [WebGL before](views/base-gl-tour.jpg) and [after](views/ready-gl-tour.jpg), and [WebGPU before](views/base-gpu-tour.jpg) and [after](views/ready-gpu-tour.jpg). The centered blue jacket, boots on the paving, leftward shadow, Cathedral framing and controls match. Ambient pedestrians and idle poses can differ because captures use elapsed time. These views check appearance after switching and cannot show a dropped frame.

The harness waits for resident readiness plus 600 ms before clicking. It checks a single Caminante, pressed state, movement over 20 cm with W, removal on returning to the tour and no page exceptions. JSON beside each capture records the stage durations. Use unique tags to retain earlier samples.

```sh
node tasks/evidence/CORE_16/start.mjs original-review-gl . gl baseline
node tasks/evidence/CORE_16/start.mjs review-gl . gl
node tasks/evidence/CORE_16/start.mjs review-gpu . gpu
node tasks/evidence/CORE_16/start.mjs interrupt-gl . gl early
node tasks/evidence/CORE_16/start.mjs interrupt-gpu . gpu early
```

Production build totals 31 files and 27,330,685 bytes (+803). Gzip JS at level 6 totals 449,485 bytes (+313). No new runtime downloads.

## Verification

The final npm test run built successfully and passed 536/537. The default-renderer bicycle test reported 19.14 ms riding against 16.66 ms walking during the parallel run. Running node --test --test-concurrency=1 tests/riding.integration.test.mjs passed 3/3 with 16.85 and 16.75 ms riding on default and fallback respectively. No thresholds changed. An earlier run before the pipeline guard also timed out waiting for debug overlay frames. That check passed on the final build.
