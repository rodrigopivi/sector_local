# ENV_57 • Street life on Mercaderes

The [street plan](../../MERCADERES.md) asks for a continuously usable walking route. The northern fronts now stand 1.6 m farther back after the plaza taper. This is a provisional game width. It leaves room for a row of 20 stone planters with iron grilles, eight shared plaza benches and eight triple lamps with paving light pools. The original southern wall, centre axis and cross-street cycle line stay in place. The first block keeps its wider plaza return. Props share the [collision dimensions](../../../src/mercaderes/route.ts) used by traversal.

## Visual review

- [Empty first block](views/before-gl-0-bench.jpg) and [furnished first block](views/after-gl-0-bench.jpg). The [street photograph](../../../references/mercaderes/walk.jpg) shows a crowd on the axis with broken patches of shade. The paired trees frame the seat without filling the view to the arch. The game has fewer people and smaller trees. Its plaza lamps are more ornate than the simple poles in the study.
- [Approach](views/after-gpu-0-15east.jpg), [second block at dusk](views/after-gpu-2-shop.jpg), [third block in rain](views/after-gpu-4-trees.jpg), [fourth block](views/after-gl-4-east.jpg) and [reverse view](views/after-gl-2-480west.jpg). Compared with the [night reference](../../../references/mercaderes/night.jpg), the paving now carries overlapping warm light. The real shops have brighter lettering and larger crowds spilling past the doors. Repeated tree shapes and evenly spaced pairs are still visible. Tree species, furniture locations and merchant activity are interpretive.
- [Capture harness](views.mjs) uses headless Chrome at 960 × 600, low textures, seed 33. The original 66 views per renderer cover nine stations in both directions and four close-ups in clear morning, dusk and wet night. Compare [before WebGPU](views/before-gpu.json) and [WebGL 2](views/before-gl.json) on 41ba33f with [after WebGPU](views/after-gpu.json) and [WebGL 2](views/after-gl.json). Residents move during capture. The original after set predates the last third-block queue adjustment and CPU tuning. The combined build includes VEH_04.
- [Focused tests](../../../tests/mercaderesLife.test.mjs) caught a shopper too near the third-block door. The queue now stands by the first display bay. Four pairs pass their original oncoming walkers. Four independent visitors turn, sit, rise and walk back during a 90 s simulation. Check floor and seat heights, bounded displacement, the plaza ramp in both directions, collision clearance, emergency departure and reset. The public walk is level beyond the approach ramp. No new grade survey is assumed. Each block has independent walks that turn short of cross traffic. The queues are stationary window shoppers.

## Cost

Both builds contain 31 files. Against a clean archive of 298f088, output grew from 27,326,135 to 27,329,318 bytes and compressed JS from 447,696 to 449,016 bytes at gzip level 6. No new runtime images, models or requests. The dominant added memory is the 36 individual residents. The [geometry counter](geometry.mjs) records 47,206,518 bytes of resident geometry and 590,048 bytes of static geometry and instance data, excluding existing broadleaf geometry, program padding, rig state, textures and driver copies. These are CPU buffer sizes, not a device memory reading.

| Block | People | Resident buffers | [Stone and glass buffers](../ENV_55/geometry.mjs) |
|---|---:|---:|---:|
| 1 | 9 | 11,256,416 | 7,181,248 |
| 2 | 9 | 11,929,882 | 7,564,252 |
| 3 | 9 | 12,089,500 | 6,847,960 |
| 4 | 9 | 11,930,720 | 7,156,820 |

The clear eastward entry rose from 45 to 70 median draws and 400,109 to 679,147 triangles on both renderers. The first bench rose from 58 to 84 draws and 851,087 to 1,137,197 triangles. Rain activation peaked at 33.3 ms on WebGPU and 16.8 ms on WebGL 2. The first wet west view was expensive on WebGPU at 6.57 M triangles and a peak of 100.1 ms. Browser timings do not establish phone performance.

## First view and reversal

Run `node tasks/evidence/ENV_57/views.mjs trace-review . gpu` and repeat with a separate tag beginning with trace and backend gl. Each fresh Caminar page starts at the plaza for 5.5 s. The harness jumps to X 76 facing east, visits each block, turns instantly west at X 544 and returns. Warm means repeating that sequence in the same page. Cold means first exposure on a fresh page, without flushing driver caches.

Initial [GPU entry](views/trace-gpu-2.json) reached 116.6 ms and [GL reversal](views/trace-gl-0.json) 266.6 ms. CPU samples on [WebGPU](views/profile-colon-gpu.json) and [WebGL 2](views/profile-colon-gl.json) implicate shader building on entry and 159 samples in getProgramParameter on GL reversal. Clearance checks also appeared throughout. The update prepares Mercaderes draws earlier, submits hidden resident skins one per frame and skips distance calculations that cannot improve the current minimum. Tests compare exact nearest distances against the original calculation. These intermediate runs still prepared skins from the plaza spawn.

| Backend and runs | First east peak ms | First reversal peak ms | Warm worst ms |
|---|---|---|---|
| WebGPU [1](views/trace-tuned-gpu-0.json) [2](views/trace-tuned-gpu-1.json) [3](views/trace-tuned-gpu-2.json) | 100 / 99.9 / 99.9 | 66.7 / 83.4 / 83.4 | 16.8 |
| WebGL 2 [1](views/trace-tuned-gl-0.json) [2](views/trace-tuned-gl-1.json) [3](views/trace-tuned-gl-2.json) | 100 / 100.1 / 100 | 100 / 100 / 99.9 | 16.8 |

First entry and reversal p50 were 16.7 ms and p95 at most 16.8 ms. These short windows can hide a single long frame. One GL entry still exceeds the proposed 100 ms flag by 0.1 ms. The previous outlier did not recur, but the browser may have cached shaders. QA_22 should check physical devices and continuous travel.

### Final combined review

[Corrected window queue](views/verify-gpu-0-queue.jpg) and [rainy night](views/verify-gl-4-queue.jpg) show both shoppers at the display and a clear door. [WebGPU](views/verify-gpu.json) and [WebGL 2](views/verify-gl.json) repeat five cameras across three phases on the combined build. No capture errors. Rain activation peaked at 33.3 and 50.1 ms respectively. The wet west view peaked at 66.6 and 16.7 ms.

Run `node tasks/evidence/ENV_57/views.mjs verify-review . gpu` for the five cameras, or replace verify-review with a fresh label for the full set. Use gl for WebGL 2. Use a fresh profile-colon prefix for CPU sampling. Preserve earlier tags.

The first full run failed the default renderer's riding interval check (18.49 ms riding vs 16.67 ms walking). After clearance pruning and integration of VEH_04, both bicycle renderer checks passed. The second full run timed out waiting for the WebGL 2 debug overlay geometry count to settle (370 vs 361). No thresholds were changed.

Reducing concurrency reproduced the geometry drift on both backends. The debug check compares the renderer's total geometry allocation before and after toggling the collider overlay. Preparing hidden skins from spawn kept changing that total even at rest. The final trigger waits until the eastern approach (X > 32, Z < −35) and the resident loader is ready. Both focused overlay tests then passed with unchanged assertions. The hard camera jump in the trace skips the approach and gives the preparation no lead time.

### Final result after moving the trigger

The production build and `npm test` passed 536/536 on 298f088 plus ENV_57. Default riding 17.33 ms vs walking 16.66 ms, WebGL 2 riding 16.56 ms vs walking 16.66 ms. Both debug overlay checks passed.

| Final runs | Cold entry peak ms | Cold Colón reversal peak ms | Warm worst ms |
|---|---|---|---|
| WebGPU [1](views/trace-final-gpu-0.json) [2](views/trace-final-gpu-1.json) [3](views/trace-final-gpu-2.json) | 100 / 100.1 / 99.9 | 66.8 / 83.4 / 83.4 | 16.8 |
| WebGL 2 [1](views/trace-final-gl-0.json) [2](views/trace-final-gl-1.json) [3](views/trace-final-gl-2.json) | 100 / 100.1 / 116.7 | 250 / 100 / 99.9 | 16.8 |

The GL reversal outlier recurred. These are the acceptance measurements for this street life pass. The earlier improvement was not consistent. The [ENV_55 profile](../ENV_55/README.md) recorded a similar spike before this work. Keep the first turn and cold entry open for QA_22. Benchmark a continuous approach on hardware before drawing conclusions about normal travel.
