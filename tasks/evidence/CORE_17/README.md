# CORE_17 • Immediate walking and startup

The character's color and three shadow passes are submitted together after the tour's initial render. The driver can compile them while the game finishes setup. The scene and material are restored synchronously, and drawing the character waits for every pass to settle. Direct play uses the same path. Pigeons join the first tour render so their instanced materials are already in use before walking. A trial with a separate walking camera preview still spent 595 ms on the first WebGL switch and was discarded.

## Timings

One matched pair per mode, in milliseconds, from CORE_16 (131c4c5) to CORE_17. Draw measures the return of the first post-processing render with Caminante attached. It includes time spent waiting for outstanding pipelines. Neither draw nor animation callbacks measure physical display presentation.

| Renderer and entry | Toggle to draw | Navigation to draw | Longest callback gap |
|---|---:|---:|---:|
| WebGPU immediate | 300 → 41 | 3830 → 3294 | 272 → 135 |
| WebGL 2 immediate | 684 → 267 | 4368 → 4121 | 677 → 354 |
| WebGPU direct | 120 → 40 | 2870 → 2794 | 139 → 145 |
| WebGL 2 direct | 615 → 56 | 3813 → 3341 | 631 → 235 |
| WebGPU settled | 2.0 → 2.4 | 5161 → 5123 | 38 → 43 |
| WebGL 2 settled | 1.9 → 2.4 | 5905 → 6006 | 40 → 45 |

The immediate WebGL tour first rendered at 3323 ms, 121 ms later than baseline. The first walk still arrived 247 ms sooner. WebGPU's first tour render moved from 2652 to 2530 ms. The extra work during setup has a cost for tour-only visitors. Every repeat toggle reached a walking draw within 1 ms. Direct WebGPU and settled peak gaps increased slightly. Early WebGL still visibly stalls, and the gaps on both backends exceed a 60 Hz frame budget. These samples are sensitive to browser caches and scheduling.

## Reproduction and review

Run each renderer serially from the repository root with new tags. The Vite plugin loads the baseline sources from Git for the original runs. It records the first render, toggle stages and callback gaps through 450 ms after the walking draw. Each browser runs immediate, settled and direct pages in order. Only the immediate page is first in a fresh browser. Immediate uses a scripted click on the first animation frame after setup. Settled waits for residents plus 600 ms. Direct uses the play query parameter.

```sh
node tasks/evidence/CORE_17/start.mjs original-gpu . gpu baseline
node tasks/evidence/CORE_17/start.mjs original-gl . gl baseline
node tasks/evidence/CORE_17/start.mjs review-gpu . gpu
node tasks/evidence/CORE_17/start.mjs review-gl . gl
```

Headless Chrome, seed 33, 960 × 600, low paving, Amanecer. No physical phone measurement. Compare [WebGPU original](views/base-gpu-early.jpg) and [updated](views/ready-gpu-early.jpg), [WebGL original](views/base-gl-early.jpg) and [updated](views/ready-gl-early.jpg). The Cathedral stays centered above the walker. The blue jacket, leftward shadow, feet on the paving and HUD remain aligned. Ambient figures can change pose between samples. These screenshots show the settled appearance after activation. The timing logs capture the interruption.

Both backends passed movement with W, single actor, pressed state, removal on return, repeat entry and page exception checks. No pipeline errors appeared. The production build has 31 files totaling 27,330,564 bytes (−121). Level 6 gzip JavaScript totals 449,515 bytes (+30). No new assets.

## Test results

The npm test build and type check passed. The parallel suite reported 532 passes and two failures. The debug process was stopped after 341 seconds when its separate rerun had already passed 12/12. The bicycle timing check reported 20.92 ms riding against 16.67 ms walking in parallel. Its isolated rerun passed 3/3 with riding intervals of 17.21 ms on WebGPU and 16.93 ms on WebGL 2. No assertions or performance thresholds changed. The parallel suite remains sensitive to load.

```sh
node --test --test-timeout=115000 tests/debug.test.mjs
node --test tests/riding.integration.test.mjs
```
