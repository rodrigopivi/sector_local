# QA_20 • San Francisco round trip

18 December 2026. Browser driver and route tests at `85f6ff5`. [Production snapshots](build.json) compare `ce689c5` (before ENV_33 opened the route) with `01b6f99` (game sources identical to `e3d9d88`, including ART_19 and ENV_42). No game code changed during this review.

**Traversal passed.** All three production loops returned, with zero browser errors, escaped boundaries or blocked routes. **First visits can freeze for several seconds.** CORE_10 tracks this before Phase A approval. No physical phone was tested.

## Real controls

| Route | Controls and renderer | Seconds | Worst gap | Highest segment p95 |
| --- | --- | ---: | ---: | ---: |
| [Flores first](forward.json) | Keyboard, WebGPU High | 231.66 | 1,433 ms | 16.8 ms |
| [Santa Catalina first](reverse.json) | Emulated touch, WebGL 2 Low | 234.36 | 5,816 ms | 33.4 ms |
| [Original Cathedral loop](original/loops/keyboard-webgpu-high-west-sprint.json) | Keyboard, WebGPU High | 154.59 | 1,433 ms | 16.8 ms |

Headless Chrome on the development Mac. Desktop used 1280 × 720. Touch used an 844 × 390 viewport, real joystick touch events through Chrome and reduced motion. The driver reads position through the production walk audit and never teleports. It fails on blocked steering, lost focus recovery, failed jump, incorrect location, broken pause, orbit, reset or browser errors. The early touch hitch occurred somewhere between spawn and the far passage mouth. Six-leg samples cannot isolate it to a specific object.

Both new loops visited the three crossings, climbed the Zela steps, approached the closed portal and took the garden flight through the rail opening. Both recorded Templo de San Francisco and Plaza San Francisco, returned to spawn, froze on pause and recovered after losing focus. Both reached 8 m/s and returned from a 0.75 radian orbit. The keyboard route used the cobbles and right sidewalk with traffic enabled. Touch used the left sidewalk and cobbles. Reduced motion suppresses new cars. [ART_19](../ART_19/README.md) separately verifies a timed live pass, player and stroller clearance and release at Moral.

[110 focused tests passed](focused.txt). The new 19 cover both steering modes at three paces in both directions, sprint jumps at four positions on each of six street closures, both faces of the garden rail, the front rail and the closed door. The initial straight line from spawn to Flores hit a plaza obstacle at X 11.19. The passing plan goes via Z 40. The original loop covers the three Cathedral doors and closed rear gate. Rain tests check interior exclusions, material restoration and repeated weather toggles. No long-term heap soak was performed.

## Transfer and rendering

[Eight production samples](performance.json) used fresh browser contexts with a cold HTTP cache, the same 1280 × 720 viewport and the Ingreso, Nave and Flores tour stops. Bytes are browser transfer sizes through resident and texture readiness plus 1.3 s. High and Low stayed below 30 MB. The entry grew by 75,944 uncompressed bytes. The comparisons measure all changes since the baseline, including residents and terrain.

| Renderer and quality | Transfer B before → final | Ready s before → final | Worst reveal CPU ms before → final | Final sustained fps |
| --- | ---: | ---: | ---: | ---: |
| WebGPU high | 24791595 → 24823079 | 3.997 → 4.003 | 33.4 → 353.3 | 60 / 60 / 60 |
| WebGPU low | 20380469 → 20411954 | 4.331 → 3.689 | 27.6 → 316.8 | 60 / 60 / 60 |
| WebGL 2 high | 24791595 → 24823079 | 16.467 → 37.959 | 340.1 → 6717 | 60 / 60 / 60 |
| WebGL 2 low | 20380469 → 20411954 | 6.601 → 5.507 | 397.1 → 6581.1 | 59.6 / 60 / 60 |

Median draws before → final were 83 → 138, 96 → 127 and 160 → 203 in tour order, for both renderers and qualities. Steady p95 was at most 16.8 ms before and after. The display capped the 2.6-second samples at 60 fps. Those steady figures exclude the first switch. Concurrent browser activity may have inflated cold timings.

For WebGL 2 the first Ingreso frame alone exceeded the 2.3-second sampling window. Its CPU duration is reported above because a single frame has no interval. A [repeat probe](reveal.json) recorded 717 ms Low and 699 ms High on first entry, then under 7 ms CPU on the second visit in each context. None of the individually timed GL calls exceeded 20 ms in that probe. This does not establish a cause. A fixed-camera jump to reference 10 also took 6.72 s on WebGL 2. Keep the slow samples alongside the faster repeats.

## Fixed views

The [reference ledger](../../SAN_FRANCISCO.md) defines the targets. [WebGPU](gpu.json), [WebGL 2](gl.json), [extra GPU angles](gpu-detail.json) and [extra GL angles](gl-detail.json) record each camera, draws, timings and errors. The development camera used seed 33, 960 × 540, vertical FOV 56°, Low, reduced motion, dry Amanecer and rainy Noche. Poses approximate the supplied views. No third-party photographs are included.

| Reference | WebGPU dry | WebGPU rain | WebGL 2 dry | WebGL 2 rain |
| --- | --- | --- | --- | --- |
| 02 | [View](views/gpu-0-02.jpg) | [View](views/gpu-4-02.jpg) | [View](views/gl-0-02.jpg) | [View](views/gl-4-02.jpg) |
| 03 | [View](views/gpu-0-03.jpg) | [View](views/gpu-4-03.jpg) | [View](views/gl-0-03.jpg) | [View](views/gl-4-03.jpg) |
| 04 | [View](views/gpu-0-04.jpg) | [View](views/gpu-4-04.jpg) | [View](views/gl-0-04.jpg) | [View](views/gl-4-04.jpg) |
| 05 | [View](views/gpu-0-05.jpg) | [View](views/gpu-4-05.jpg) | [View](views/gl-0-05.jpg) | [View](views/gl-4-05.jpg) |
| 06 | [View](views/gpu-0-06.jpg) | [View](views/gpu-4-06.jpg) | [View](views/gl-0-06.jpg) | [View](views/gl-4-06.jpg) |
| 07 | [View](views/gpu-0-07.jpg) | [View](views/gpu-4-07.jpg) | [View](views/gl-0-07.jpg) | [View](views/gl-4-07.jpg) |
| 08 | [View](views/gpu-0-08.jpg) | [View](views/gpu-4-08.jpg) | [View](views/gl-0-08.jpg) | [View](views/gl-4-08.jpg) |
| 09 | [View](views/gpu-0-09.jpg) | [View](views/gpu-4-09.jpg) | [View](views/gl-0-09.jpg) | [View](views/gl-4-09.jpg) |
| 10 | [View](views/gpu-0-10.jpg) | [View](views/gpu-4-10.jpg) | [View](views/gl-0-10.jpg) | [View](views/gl-4-10.jpg) |
| 12 | [View](views/gpu-0-12.jpg) | [View](views/gpu-4-12.jpg) | [View](views/gl-0-12.jpg) | [View](views/gl-4-12.jpg) |
| 13 | [View](views/gpu-0-13.jpg) | [View](views/gpu-4-13.jpg) | [View](views/gl-0-13.jpg) | [View](views/gl-4-13.jpg) |
| 16 | [View](views/gpu-0-16.jpg) | [View](views/gpu-4-16.jpg) | [View](views/gl-0-16.jpg) | [View](views/gl-4-16.jpg) |
| 17 | [View](views/gpu-0-17.jpg) | [View](views/gpu-4-17.jpg) | [View](views/gl-0-17.jpg) | [View](views/gl-4-17.jpg) |
| 18 | [View](views/gpu-0-18.jpg) | [View](views/gpu-4-18.jpg) | [View](views/gl-0-18.jpg) | [View](views/gl-4-18.jpg) |
| cornerA | [View](views/gpu-0-cornerA.jpg) | [View](views/gpu-4-cornerA.jpg) | [View](views/gl-0-cornerA.jpg) | [View](views/gl-4-cornerA.jpg) |
| cornerB | [View](views/gpu-0-cornerB.jpg) | [View](views/gpu-4-cornerB.jpg) | [View](views/gl-0-cornerB.jpg) | [View](views/gl-4-cornerB.jpg) |
| gate | [View](views/gpu-0-gate.jpg) | [View](views/gpu-4-gate.jpg) | [View](views/gl-0-gate.jpg) | [View](views/gl-4-gate.jpg) |
| nave | [View](views/gpu-0-nave.jpg) | [View](views/gpu-4-nave.jpg) | [View](views/gl-0-nave.jpg) | [View](views/gl-4-nave.jpg) |
| 02-statue | [View](views/gpu-detail-0-02-statue.jpg) | [View](views/gpu-detail-4-02-statue.jpg) | [View](views/gl-detail-0-02-statue.jpg) | [View](views/gl-detail-4-02-statue.jpg) |
| 04-centre | [View](views/gpu-detail-0-04-centre.jpg) | [View](views/gpu-detail-4-04-centre.jpg) | [View](views/gl-detail-0-04-centre.jpg) | [View](views/gl-detail-4-04-centre.jpg) |
| 12-reverse | [View](views/gpu-detail-0-12-reverse.jpg) | [View](views/gpu-detail-4-12-reverse.jpg) | [View](views/gl-detail-0-12-reverse.jpg) | [View](views/gl-detail-4-12-reverse.jpg) |
| 17-shops | [View](views/gpu-detail-0-17-shops.jpg) | [View](views/gpu-detail-4-17-shops.jpg) | [View](views/gl-detail-0-17-shops.jpg) | [View](views/gl-detail-4-17-shops.jpg) |
| nave-eye | [View](views/gpu-detail-0-nave-eye.jpg) | [View](views/gpu-detail-4-nave-eye.jpg) | [View](views/gl-detail-0-nave-eye.jpg) | [View](views/gl-detail-4-nave-eye.jpg) |
| pan0 | [View](views/gpu-detail-0-pan0.jpg) | [View](views/gpu-detail-4-pan0.jpg) | [View](views/gl-detail-0-pan0.jpg) | [View](views/gl-detail-4-pan0.jpg) |
| pan1 | [View](views/gpu-detail-0-pan1.jpg) | [View](views/gpu-detail-4-pan1.jpg) | [View](views/gl-detail-0-pan1.jpg) | [View](views/gl-detail-4-pan1.jpg) |
| pan2 | [View](views/gpu-detail-0-pan2.jpg) | [View](views/gpu-detail-4-pan2.jpg) | [View](views/gl-detail-0-pan2.jpg) | [View](views/gl-detail-4-pan2.jpg) |
| pan3 | [View](views/gpu-detail-0-pan3.jpg) | [View](views/gpu-detail-4-pan3.jpg) | [View](views/gl-detail-0-pan3.jpg) | [View](views/gl-detail-4-pan3.jpg) |
| pan4 | [View](views/gpu-detail-0-pan4.jpg) | [View](views/gpu-detail-4-pan4.jpg) | [View](views/gl-detail-0-pan4.jpg) | [View](views/gl-detail-4-pan4.jpg) |

- **02–06.** The supplemental statue and center views show the garden steps meeting Zela, ironwork above the full flight and closed doors. There is no atrium ramp per the updated direction. From the left lane the canopy obscures the bell tower more than in reference 05. Moving to the center restores the silhouette. Night lighting on the church and statue is weak.
- **07–10 and 12.** The gridded corner, pale walls, pink frontage, planter rows and paving read clearly in daylight. The reverse view picks up the Cathedral tower. The side streets end sooner than the photographs suggest. The five Moral positions, spaced 5 cm apart, showed consistent corners with no obvious flashing. This samples discrete positions.
- **13 and 16–18.** The church is difficult to distinguish from the first block, especially in rain. The passage mouth reads as a continuous route, but the shopfronts are sparse and the umbrella seating of reference 17 is not reproduced at that position. The nave stayed dry in both wet views. The eye-height supplemental view accounts for the raised nave floor.

## Repeat

Run from the repository root. Use a clean output directory for a new evidence set. Keep prior captures under version control. Run stages separately to limit GPU contention.

```sh
SF_QA=1 BASE=ce689c5 OUT=qa-output/QA_20/original LOOPS=keyboard:webgpu:high:west:sprint node tools/cathedralLoop.mjs build loops
for stage in forward reverse gpu gl gpu-detail gl-detail compare reveal
do
  node tools/sanFranciscoLoop.mjs "$stage" || exit 1
done
node --test tests/sanFrancisco*.test.mjs tests/cathedralLoop.test.mjs tests/barriers.test.mjs tests/elevations.test.mjs tests/rain.test.mjs tests/nave.test.mjs
```
