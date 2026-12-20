# Cold Mercaderes entry

19 December 2026 • Baseline 6f33655. The [previous review](../CORE_14/README.md) recorded 116.6–116.8 ms on an abrupt move from plaza spawn to X 76. The first frame linked no new render pipelines. The [instrumented replay](entry.mjs) times calls to the renderer by object and parent as well as tracing the actual frame intervals.

## Cause and change

In the [first WebGL 2 replay](views/probe-before-0.json), rendering the barriers accounted for 82.2 ms across 22 render calls. The Mercaderes trees took 30.9 ms and the resident group took 1.5 ms. These are inclusive wall times. Nested shadow and scene passes overlap, so do not sum them. Zero new programs can still mean substantial work for previously unseen instances.

The [change](../../../src/plaza.ts) submits each existing rail batch to the existing preparation queue on a separate animation frame during walking. No extra scene objects, visibility changes, collision changes or new assets. In the [repeat](views/probe-rails-0.json) the 22 calls took 2.4 ms and the CPU peak fell from 114.1 to 34.7 ms. Trees still took 31.4 ms. The approach uses spare time before arriving at the street. Immediate jumps before preparation finishes may still stall.

## Method

Headless Chrome, 960 × 600, low textures, dawn, seed 33. Each fresh page waits for residents, enters walking mode at the plaza for 5.5 seconds and then visits the same six views twice. Cold means first visit in that page. Browser and driver caches are not explicitly cleared. A separate script drives the visible desktop walk. The preparation queue is asynchronous and the project does not gate controls on its completion.

From the repository root, use fresh tags in a separate checkout to keep the original traces.

```sh
mkdir -p qa-output/CORE_15
node tasks/evidence/CORE_15/entry.mjs review-gl . gl
node tasks/evidence/CORE_15/entry.mjs review-gpu . gpu
node tasks/evidence/CORE_15/entry.mjs probe-spawn-off . gl
node tasks/evidence/CORE_15/entry.mjs probe-spawn-on . gl
sed 's/QA_22/CORE_15/g' tasks/evidence/QA_22/walk.mjs >qa-output/CORE_15/walk.mjs
node qa-output/CORE_15/walk.mjs desktop-settled . gpu
```

The two spawn probes omit or time the preparation loop via a development server transform. The regular runs fail on page errors or a cold entry or reversal at 100 ms or more. Frame intervals use animation timestamps and can understate CPU time on individual callbacks.

## Results

| Renderer | Cold entry peak ms | CPU peak on entry ms | Cold turn peak ms | Warm worst ms |
| --- | --- | --- | --- | --- |
| WebGL 2 [1](views/final-gl-0.json) [2](views/final-gl-1.json) [3](views/final-gl-2.json) | 16.8 / 33.3 / 16.8 | 32.6 / 33.2 / 32.9 | 16.8 / 16.8 / 16.8 | 16.8 |
| WebGPU [1](views/final-gpu-0.json) [2](views/final-gpu-1.json) [3](views/final-gpu-2.json) | 33.3 / 16.8 / 16.8 | 33.0 / 31.4 / 32.6 | 16.8 / 16.8 / 16.8 | 16.8 |

All six entry samples retained 89 median draws. There were no reported browser errors. Some cold frames still exceed a 60 fps budget.

The [desktop test](views/desktop-settled.json) used visible Chrome on Apple Metal 3 WebGPU at 960 × 540 with DPR 1 and low textures. The same three legs as CORE_14 recorded medians of 8.3 ms, p95 of 8.7 / 9.2 / 9.2 ms and peaks of 16.7 / 9.4 / 41.6 ms for first movement, approach to the rail and reversal. The [original](../CORE_14/views/desktop-settled-approach.jpg) and [new view](views/desktop-settled-approach.jpg) retain the panel stripes, weighted feet, shadows and visible gap to the distant buildings. Geometry and camera limits are unchanged. No physical phone test.

### Separate spawn check

The WebGL 2 spawn interval peaked at 150 ms with [preparation disabled](views/probe-spawn-off-0.json) and 149.9 ms with [preparation enabled](views/probe-spawn-on-0.json). In both cases the first switch from the tour to walking at X 0, Z 35 was the only interval above 35 ms in the 5.5 s sample. The first rail submission began at 467 ms, well after that gap. The 19 submissions finished by 768 ms. The longest took 12.8 ms including asynchronous wait time. First Mercaderes entry in this pair went from 100 to 16.8 ms. This is evidence of a separate initial walking stall that warrants profiling. It does not establish performance when starting the game directly in play mode.

The production build contains 31 files at 27,329,882 bytes, up 86 bytes over CORE_14. Gzip JS at level 6 totals 449,172 bytes, up 16 bytes.

## Integration checks

The production build and `node --test --test-concurrency=1 tests/*.test.mjs` passed 537/537, including stable debug overlay allocation on both renderers. Sequential keyboard cycling averaged 17.01 ms on WebGPU and 17.17 ms on WebGL 2 against 16.66 ms walking. The same two cycling tests in isolation averaged 16.88 and 16.53 ms. Separate debug run passed 12/12.

Default concurrent `npm test` did not pass consistently. The first run had a stalled Chrome newPage that was terminated and a WebGPU cycling interval failure. A repeat failed only the WebGPU cycling interval (18.93 ms). A clean parallel run passed 535/537, with keyboard cycling at 33.57 and 37.50 ms during concurrent browser tests. The results are sensitive to load. A regression under contention cannot be ruled out. No test limits were changed.
