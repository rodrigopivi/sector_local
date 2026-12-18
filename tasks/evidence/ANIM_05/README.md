# ANIM_05 • Idle motion

Base 08e5daf. The protagonist now keeps moving a little when standing still. The motion comes from the new `src/idle.ts`, and `src/protagonist.ts` applies it to the bones. The root, the capsule and the camera are not touched.

## What moves

| Layer | Motion | Range |
| --- | --- | --- |
| Breathing | Chest lifts, shoulders rise, arms open slightly. Inhale takes 40% of the breath. Each breath has its own length (3.8–5 s) and depth. | Chest 0.6°, shoulders 3 mm |
| Exertion | After a run, breathing doubles in rate and gets deeper, then calms over about half a minute. | Rate up to 2.1× |
| Gaze | The head turns in small steps and holds them 2–6 s. About one change in six is a longer glance (16–24°) that returns. A critically damped spring drives each turn, and the chest follows with a lag. A slow nod and tilt run on their own timers. | Head yaw under 0.5 rad and roll under 0.08 rad in tests |
| Weight | The body settles on one leg for 3.5–9 s, shifts to the other leg or back to both, and seldom repeats a side. The pelvis moves 17 mm toward the loaded leg and the loaded hip rises 3°. The free knee bends. The shoulders tilt against the hip so the head stays level. | Pelvis 12–20 mm in tests |
| Arms and hands | Slow drift of the upper arms and elbows on separate clocks. The arm on the loaded side hangs slightly back. Every 12–26 s one forearm lifts briefly, as if to touch the strap. | Elbow −0.05 to +0.07 rad, reach 0.5 rad |
| Sway | Postural sway from four incommensurate sines. | Under 0.3° |

Each layer runs on its own clock with seeded random draws, so the parts never line up into a loop. The test checks lags from 5 s to 2 min, and no lag reproduces the gaze track.

The feet stay put. In the rolled pelvis frame the ankle target becomes a full 3D two-bone solve: thigh splay, knee bend and sole roll. This path runs only while idle. While walking, the original planar solve runs unchanged.

## Transitions and limits on motion

- **Into idle:** idle starts 0.45 s after the last movement, once the gait's own stop settle has finished. It fades in with a 0.6 s time constant.
- **Out of idle:** the first step, or leaving the ground, cuts the idle with a 70 ms time constant. After 250 ms of walking less than 3% is left. After 1 s, every mesh transform is bit-identical to a body that never idled.
- **Reduced motion:** the body stands completely still, and an idle already under way fades out. Captures and tests that emulate reduced motion are unchanged.
- **Pause and frozen time:** pausing stops `walk.advance`, so idle stops too. Zero `dt` freezes the pose. Idle time comes only from `dt`, so the same frame sequence always gives the same pose.
- **Shadow refresh:** `pose()` asks for a refresh only when the pelvis moves 1.5 mm or a head or elbow angle changes 0.012 rad since the last request. That is about 10% of idle frames at 60 Hz; breathing alone never triggers one.

## Captures

All captures are 1280 × 720 headless Chrome 159 with seeded randomness and stamped 60 Hz frames, crop 340 × 450. Each set has a 16 s idle from behind sampled at 4 Hz, the same from the front after a mouse-drag orbit, the first step at 20 Hz and the stop at 10 Hz. Run [idle.mjs](idle.mjs) for each build. Add `GL=1` for WebGL 2.

| View | Base WebGPU | Branch WebGPU | Branch WebGL 2 |
| --- | --- | --- | --- |
| Idle, rear | [webp](stills/base-webgpu-rear.webp) | [webp](stills/branch-webgpu-rear.webp) · [sheet](stills/branch-webgpu-rear-sheet.jpg) | [webp](stills/branch-webgl2-rear.webp) |
| Idle, front | [webp](stills/base-webgpu-front.webp) | [webp](stills/branch-webgpu-front.webp) · [sheet](stills/branch-webgpu-front-sheet.jpg) | [webp](stills/branch-webgl2-front.webp) |
| First step | [webp](stills/base-webgpu-start.webp) | [webp](stills/branch-webgpu-start.webp) · [sheet](stills/branch-webgpu-start-sheet.jpg) | [webp](stills/branch-webgl2-start.webp) |
| Stop and settle | [webp](stills/base-webgpu-stop.webp) | [webp](stills/branch-webgpu-stop.webp) · [sheet](stills/branch-webgpu-stop-sheet.jpg) | [webp](stills/branch-webgl2-stop.webp) |

[motion.json](motion.json) measures each 16 s idle.

| Measure | Base | Branch WebGPU | Branch WebGL 2 |
| --- | --- | --- | --- |
| Mean grey-level change in the figure box against the first frame, rear | 0.63 (residents passing behind) | 3.89 | 3.89 |
| Same, front | 0.00 | 3.63 | 3.67 |
| Distinct root positions (`data-feet`) | 1 | 1 | 1 |
| Upper facade patch after 16 s | unchanged | unchanged | unchanged |

The base body is a statue. On the branch, the frames show the head turning and tilting a little, the pelvis shifting with the free knee bending, and the elbows drifting, while the shoes stay planted. The two backends match closely.

## Cost

[measure.mjs](measure.mjs) alternates base and branch builds in ABBA order on each backend with motion enabled, 3 s after spawn. It records 60 frames standing and 60 walking. Results are in [measure.json](measure.json). These are headless results on an M4 Max, not phone measurements.

| Backend | Standing fps base → branch | Standing callback median (ms) | Standing callback p95 (ms) | Walking callback median (ms) | Draws |
| --- | --- | --- | --- | --- | --- |
| WebGPU 1280 × 720 | 60 → 60 | 3.1, 3.2 → 3.3, 3.5 | 3.6 → 3.7, 3.8 | 7.4, 7.8 → 7.6, 7.7 | 200/512 unchanged |
| WebGL 2 1280 × 720 | 60 → 60 | 2.9, 3.0 → 2.9, 3.0 | 3.2, 3.4 → 3.3, 3.5 | 7.2, 7.4 → 7.5, 7.1 | 198/511 unchanged |
| Touch 390 × 844 | 30 → 30 | 3.6, 3.4 → 3.2, 3.3 | 5.6, 6.5 → 10.1, 9.1 | 7.4, 7.3 → 7.3, 7.7 | 123/417 unchanged |

- **Frame rate:** frame rate and the frame-interval p95 are unchanged on every backend.
- **Standing cost:** while standing, the median callback grows 0.1–0.3 ms at most.
- **Touch shadow frames:** the touch p95 while standing rises by about 3–4 ms. That comes from the occasional frames where the idle refreshes the shadow cascades. Every other frame keeps the cached shadow maps.
- **Bundle:** main JS grows 4,144 B, from 1,062,318 to 1,066,462 B (1,856 B gzip, from 326,251 to 328,107). No new assets.

## Tests

- [tests/idle.test.mjs](../../../tests/idle.test.mjs): 8 tests. They cover two minutes of idle at 30, 60 and 120 Hz, with the root fixed, soles under 2 mm and the head bounded. They also cover determinism and zero-time freeze, reduced motion, the first step and walking matching a body that never idled, variation without loops, and breathing after a sprint.
- **Mutation checks:** turning off the 3D leg solve fails 3 tests; ignoring reduced motion fails 1.
- **Focused set:** the idle, gait, jump, turn, follow and portal stair tests pass 63/63 ([focused-test.txt](focused-test.txt)).
- **Full suite:** `npm test` passes 313/313 ([npm-test.txt](npm-test.txt)). The `# failed 1 WebGL 2` line in it is a scenario label from the renderer fallback test, not a failure.

## Limits

- **Eyes:** the protagonist has no separate eyes, so gaze is head and chest only.
- **Hands:** they have no finger bones, so hand motion comes only from the forearms.
- **Weight shift sliding:** the planted shoes can move by up to 1.1 mm during a weight shift. The foot's roll compensation is an Euler approximation.
- **Stale shadow:** the body's own shadow can lag by up to the refresh threshold between refreshes, so by 1.5 mm or 0.012 rad.
- **Arrival timing:** idle starts at the same delay after every stop.
- **Looking at things:** gaze does not look at nearby residents or landmarks.
- **Phones:** not tested on a physical phone.

## Backpack removal (separate commit)

On request, the protagonist no longer carries a backpack. The removed parts are the canvas pack, its leather base, rolled flap, front pocket, top handle and webbing, both shoulder straps, the leather tabs, brass buckles and loops, the cross stitching, the embroidered patch and the zipper pull. These were 21 lines in `src/protagonist.ts` and the unused `canvas` colour. The blue hoodie, hood, rolled edges, both drawcords and their aglets, the hair, the face and all animation code are unchanged. The pedestrians' own `pack` style is untouched.

Captures use [idle.mjs](idle.mjs) at the same settings as above, on the build with the pack removed.

| View | WebGPU | WebGL 2 |
| --- | --- | --- |
| Idle, rear | [webp](stills/nopack-webgpu-rear.webp) · [sheet](stills/nopack-webgpu-rear-sheet.jpg) | [webp](stills/nopack-webgl2-rear.webp) |
| Idle, front | [webp](stills/nopack-webgpu-front.webp) | [webp](stills/nopack-webgl2-front.webp) |
| First step and stop | [webp](stills/nopack-webgpu-start.webp) · [sheet](stills/nopack-webgpu-start-sheet.jpg) | [webp](stills/nopack-webgl2-start.webp) |

[nopack-back-zoom.jpg](stills/nopack-back-zoom.jpg) shows the back at 3× zoom: with the pack, then without it on WebGPU, then without it on WebGL 2.

- **Back of the hoodie:** the fabric is closed and continuous from the hood to the dark hem band, with the same fold shading as the sides. It has no holes, floating strap ends or leftover buckles. The hood now reads as a soft roll across the shoulders.
- **Arms:** the arms keep the clearance they had around the pack, so they hang slightly away from the torso. That looks natural on the hoodie, and changing it would affect walking, so it stays.
- **Movement and camera:** feet and root stay fixed while idle (1 distinct position on both backends), and the upper facade patch is unchanged.
- **Size:** 63,948 → 60,096 triangles (−3,852). There are still 16 meshes, because the pack was merged into the chest mesh, so draws are unchanged. Main JS goes from 1,066,462 to 1,065,186 B (gzip 328,107 → 327,575).
- **Tests:** the focused idle, gait, jump, turn, follow, portal stair and pedestrian tests pass 88/88 ([focused-test-nopack.txt](focused-test-nopack.txt)). `npm test` passes 313/313 ([npm-test-nopack.txt](npm-test-nopack.txt)).
- **Out-of-scope comment:** a comment in `src/gait.ts` (line 91) still says the elbows clear "the pack and hoodie". That file is outside the ANIM_05 scope, so it is left for its owner.
