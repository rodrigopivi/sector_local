# CORE_10 • First views and the Cathedral approach

18 December 2026. Headless Chrome on the development Mac. No physical phone or tablet. The baseline was built from a9f4d71. The ENV_44 reservation at 4d1ac3c changed only the board. These runs exclude Iris's pending garden changes.

## Why the first frame stalled

WebGL 2 waited on synchronous shader status queries. In the [High baseline](profiles/profile.json), 50 getProgramParameter calls over 12 ms consumed 5,071 ms of the 5,429.5 ms Ingreso frame. The second visit took 7.2 ms. In the [Low baseline](profiles/gl-low.json), the same calls consumed 5,027 ms. Three r180 emits unique buffer identifiers for the per-batch transform array and each material's copy of the cascade splits. After switching only the matrices, a diagnostic build still took 4,956 ms on first entry. Comparing the resulting GLSL exposed identical fragment shaders differing only in the generated cascade buffer number.

The sun now reuses one shadow expression with live camera splits. WebGL 2 reserves 1,001 matrix slots per small static batch to select Three r180's built-in vertex attribute path. This costs 6,917,952 additional bytes of typed arrays plus possible backing GPU storage. WebGPU keeps its original matrix allocation. Actual instance counts, transforms, colors and culling stay intact. DynamicDrawUsage batches keep their buffers. Check this threshold and the shader counts on any Three upgrade. No preload, new texture, hidden camera pass or change to district visibility.

The [reverse approach](profiles/walk.json) hit a 5,828 ms callback at t=37,784 ms with feet at (−52.161, −0.010, −57.485) m. Replaying followCamera with the traversal blocks, reduced motion and the initial heading places the eye at (−52.161, 1.733, −54.025). This crosses the Z < −54 district visibility test in plaza.ts. The [same approach](profiles/after-walk.json) now took 708 ms at essentially the same position, with four program links. The north leg's worst frame gap fell from 5,816 to 700 ms. The p95 stayed at 33.4 ms.

## Fresh browser comparisons

One process at a time, fresh HTTP cache, 1280 × 720 tour. OS and graphics driver caches may survive a Chrome restart. Control is elapsed time through the first displayed canvas backend marker, a proxy for input readiness. Ready also waits for residents and paving. Bytes include another 1.3 seconds. Ingreso values are worst CPU callback times in the first and second 65-frame samples, separated by Apertura. All times below are milliseconds.

| Renderer | Control before → after | Ready before → after | First before → after | Repeat before → after | Transfer after |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 High | 10315 → 3450 | 11657 → 4488 | 5429.5 → 428.5 | 7.2 → 6.4 | 24,824,272 B |
| WebGL 2 Low | 10637 → 10515 | 11806 → 11691 | 5395.7 → 798.3 | 6.8 → 6.4 | 20,413,148 B |
| WebGPU High | 2705 → 2794 | 3590 → 3707 | 313.5 → 324.1 | 8.1 → 6.2 | 24,824,272 B |
| WebGPU Low | 2550 → 2782 | 3559 → 3659 | 312.7 → 324.7 | 8.1 → 7.0 | 20,413,148 B |

[Raw profiles](profiles/) include the startup and subsequent samples. The original High probe is profile.json. Baseline probes predate the link counter. First Ingreso now links five WebGL programs, repeat zero. Tour p95 intervals stayed at or below 16.8 ms. Median draws remained 138 / 127 / 203 at Ingreso / Nave / Flores. Initial transfer grew by 206–207 bytes. The Low cold start can still take over ten seconds. Graphics cache variation makes a single run unsuitable for claiming a startup speedup.

[QA_20](../QA_20/performance.json) measured the pre-extension ce689c5 and the expanded street. Its first Ingreso CPU maxima were 340 → 6717 ms and 397 → 6581 ms on WebGL High and Low, 33 → 353 ms and 28 → 317 ms on WebGPU. Its readiness figures were 16467 → 37959, 6601 → 5507, 3997 → 4003 and 4331 → 3689 ms respectively, using a different readiness window. Transfer was 24.79 → 24.82 MB High and 20.38 → 20.41 MB Low. Median draws were 83 → 138, 96 → 127 and 160 → 203, with steady p95 at most 16.8 ms. The extension still has a noticeable first-use cost, especially on WebGL Low.

## Reproduction

Build each revision into a separate directory. From the current checkout run these commands sequentially with unique tags. Pass the build directory as the final argument for a saved baseline.

```sh
npm run build
node tools/firstView.mjs low-test gl low tour
node tools/firstView.mjs high-test gl high tour
node tools/firstView.mjs gpu-high-test gpu high tour
node tools/firstView.mjs gpu-low-test gpu low tour
node tools/firstView.mjs walk-test gl low walk
```

## Production routes

Run the QA_20 driver with the candidate production directory, using the exported runLoop and route functions and a separate output directory. All three completed at 8 m/s peak, zero failures and zero page errors. Each route includes an intentional pause. The largest raw intervals of 1,433 ms on keyboard and 1,483 ms on touch occur in the pause segment and match QA_20. The table shows the largest gap in segments without that pause and the highest p95 across all segments.

| Route | Seconds | Gap | p95 |
| --- | ---: | ---: | ---: |
| [Flores first, keyboard WebGPU High](forward.json) | 230.91 | 283.3 ms | 16.8 ms |
| [Santa Catalina first, emulated touch WebGL 2 Low](reverse.json) | 226.74 | 316.6 ms | 33.4 ms |
| [Cathedral, keyboard WebGPU High](cathedral.json) | 154.21 | 266.7 ms | 16.8 ms |

Both street runs announced the temple and plaza, recovered from pause and blur, then respawned correctly. The Cathedral run tested the west barriers and the closed rear entrance with sprint jumps. The touch run used 844 × 390 and reduced motion. Full route runs followed the isolated profiles, so graphics caches may be warmer.

## Visual review

[WebGL 2](gl.json) and [WebGPU](gpu.json) used the QA_20 capture procedure in tools/sanFranciscoLoop.mjs with the saved poses, 960 × 540, FOV 56°, seed 33, Low, reduced motion, dry Amanecer and wet Noche. The extra rear pose looks from (6, 1.685, −122.4) toward (6, 1.685, −116.5). The [20 captures](views/) recorded no page errors. The 16 poses shared with QA_20 matched its median draw counts. These are short camera-switch samples. The first wet WebGPU rear view still took 1,306 ms CPU, with a 1,300 ms frame gap and a 16.7 ms median over nine frames. That isolated switch merits follow-up.

- [Church approach before](../QA_20/views/gl-0-05.jpg) and [after](views/gl-0-05.jpg) show the same sun boundary, fence, pedestrian, red planters and foliage. The trees remain denser than in reference 05. [Wet night](views/gl-4-05.jpg) keeps the lamplight on the cobbles and visible streaks outside.
- [Block before](../QA_20/views/gpu-0-10.jpg) and [after](views/gpu-0-10.jpg) retain the planter alignment and barred windows. No detached shadows or missing batches were apparent. The pale façades still look cleaner than the photographs.
- The [rear doors](views/gpu-4-rear.jpg) remain shut. [WebGPU](views/gpu-4-nave.jpg) and [WebGL 2](views/gl-4-nave.jpg) show a dry interior under rainy conditions.
- Running node tasks/evidence/ART_19/live.mjs held the crossing at Moral during the pass, paused the car at X 74.99, resumed through X 64.95, released the crossing, and reset traffic on return to tour with no browser errors.

The four focused tests passed. The first npm test run timed out on the WebGPU debug collider count. The isolated retry passed, followed by 433/433 on a full npm test rerun with unchanged code. The rebuilt production files matched the route candidate byte for byte.
