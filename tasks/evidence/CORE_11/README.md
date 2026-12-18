# CORE_11 • Plaza exit, weather and bench contact

## First visits

Headless desktop Chrome, 1280 × 720, low texture setting, fresh browser per renderer. Walk from spawn with S then D to X > 51. The district becomes visible at X > 48. Escape to Apertura, choose Noche, wait for phase 4 and toggle Lluvia. Frame intervals in ms include main-thread stalls. Each column is a single run. Timing excludes startup and the lighting transition.

| Renderer | Longest walk frame before → after | Longest rain frame before → after | Median draws walking / raining, unchanged |
| --- | --- | --- | --- |
| [WebGPU before](before-gpu.json) / [after](final-gpu.json) | 383.3 → 16.8 | 1466.6 → 33.4 | 538 / 372 |
| [WebGL 2 before](before-gl.json) / [after](final-gl.json) | 433.4 → 183.4 | 816.6 → 33.3 | 538 / 192 |

The two original walk stalls both occur at X = 48.01. Neither renderer logged a gap over 45 ms there after staging the district draws. The remaining WebGL 2 gaps occurred at spawn, X = 0 and Z = 36.0 and 37.8. Both renderers still have long startup frames. These readings cannot predict physical phone performance or guarantee every approach is smooth, particularly if the camera jumps straight into the district.

The baseline predates Iris's ENV_45 addition. The after run includes that geometry. The final change to the edge of the rain mask at the new nave was tested separately. The baseline observed about 4 seconds of rain and the after run 10.5 seconds to include the first reflection and full wetting. The first click took 215 / 248 ms to register as active while the browser continued drawing frames. Median rain CPU time was 4.7 → 4.4 ms and 3.2 → 3.1 ms respectively. Production entry and lazy weather chunk sizes went from 1148.25 / 6.28 kB to 1152.07 / 7.61 kB including ENV_45. No extra media. Dry players still skip the weather download.

## Visual review

| Apertura at night | Dry | Early rain | Intermediate | Wet |
| --- | --- | --- | --- | --- |
| WebGPU | [dry](views-gpu-dry.jpg) | [0.8 s](views-gpu-falling.jpg) | [~3.2 s](views-gpu-middle.jpg) | [~10 s](views-gpu-wet.jpg) |
| WebGL 2 | [dry](views-gl-dry.jpg) | [0.8 s](views-gl-falling.jpg) | [~3.2 s](views-gl-middle.jpg) | [~10 s](views-gl-wet.jpg) |

The streaks appear before strong highlights. On WebGPU the cathedral and lamp reflections form in patches around the central path. WebGL 2 retains a darker, subtler sheen. Rain ramps over 1.2 seconds. Paving takes 3 seconds once the wet materials and hidden reflection are ready. That preparation can delay the first sheen by several seconds. Dawn resets immediately. Reduced motion skips interpolation.

[Standing](standing.jpg) · [Lowering](lowering.jpg) · [Seated](seated.jpg) · [Rising](rising.jpg)

Same park bench, morning, 800 × 540, development WebGPU. The torso stays above the slats and the legs bend throughout the transition. Hips measured 1.922, 1.785, 1.653 and 1.784 m over a 1.603 m seat. The simulation test also checks each 60 Hz step for a drop or jump. Some foot sliding remains in the original approach animation. The shot places a visitor at the end of the route and shortens the wait on the bench.

## Repeat

Run from the repository root. Use a new tag for each timing or capture run. Screenshots run separately to avoid changing the timing measurements.

```sh
mkdir -p qa-output/CORE_11
npm run build
node tasks/evidence/CORE_11/check.mjs repeat gpu gl
CAPTURE=1 RAIN_ONLY=1 node tasks/evidence/CORE_11/check.mjs images gpu gl
CANCEL=1 RAIN_ONLY=1 node tasks/evidence/CORE_11/check.mjs cancel gpu
node tasks/evidence/CORE_11/bench.mjs
```

## Checks

Production build passed. The WebGPU cancellation run returned to dawn and then night during the first load, stayed dry, and enabled rain successfully on the next click. The full npm test run passed 437/439. The sunrise browser process hung and was stopped, and the keyboard movement check timed out. Isolated reruns of sunrise (1/1) and traversal (15/15 including keyboard and touch) passed. All other tests including the new bench, platform and rain reversal checks passed on the first run.
