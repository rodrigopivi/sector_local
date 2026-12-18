# ART_19 • Calle Moral

Runtime and tests at `8cc6e4c`, based on `2cf0b23`. [REF_06](../REF_06/README.md) records the ordering of [OpenStreetMap way 23994451](https://www.openstreetmap.org/way/23994451) (© OpenStreetMap contributors). Both arms share the same one-way restriction. Facing the church, cars pass from right to left along decreasing X. The code checks the direction from ART_18 and disables cars if Moral is absent or the direction changes.

## Behavior

The two panel banks keep the original walking boundary at each end of Moral. A 2.6 m opening between them lines up with the right-hand lane. Vehicles start and finish behind the existing backdrops. The recessed openings are provisional scenery at the edges of the map. A player cannot follow the car beyond the boundary.

The local hatchback has four paint colors. One passes at a time, at most 4.4 m/s, with repeating gaps of 17, 26, 13 and 22 seconds after the previous exit. These are game choices. The car never changes Z. It waits behind the sidewalk for anyone already crossing. Approaching residents wait at the curb until the rear clears. The player has priority, including in the side streets. Movement checks the car's footprint on each walking substep. An active pass finishes if reduced motion is enabled, then there are no new passes. Returning to the tour releases the crossing and resets traffic.

## Matched review

Chrome headless, 960 × 540, low texture mode, seed 33, vertical FOV 56°. Run `node tasks/evidence/ART_19/views.mjs tag checkout gpu` and repeat with `gl` and a fresh tag. The script holds a simulated pass near X 68 for repeatable inspection. The JSON alongside each set includes coordinates, draw calls and frame samples. The first iteration is retained under `after`. The final pass moves spawning farther behind the backdrops, adds wheel arches, separates the doors and makes the lamps visible at night.

| View | Baseline | Final | Median draws |
| --- | --- | --- | --- |
| WebGPU daylight | [Before](views/before-gpu-1-moral.jpg) | [After](views/final-gpu-1-moral.jpg) | 76 → 83 |
| WebGPU along Moral | [Before](views/before-gpu-1-arm.jpg) | [After](views/final-gpu-1-arm.jpg) | 41 → 48 |
| WebGPU rainy night | [Before](views/before-gpu-4-moral.jpg) | [After](views/final-gpu-4-moral.jpg) | 140 → 154 |
| WebGL 2 daylight | [Before](views/before-gl-1-moral.jpg) | [After](views/final-gl-1-moral.jpg) | 76 → 83 |
| WebGL 2 along Moral | [Before](views/before-gl-1-arm.jpg) | [After](views/final-gl-1-arm.jpg) | 41 → 48 |
| WebGL 2 rainy night | [Before](views/before-gl-4-moral.jpg) | [After](views/final-gl-4-moral.jpg) | 77 → 84 |

References 07–09 show cross traffic framed by the contrasting corners, planters and open cobblestones. The passing car briefly interrupts that view and leaves both pedestrian streetscapes legible above the roof. The lamps and rims read on both renderers. The glass is opaque, the silhouette is angular and the narrow openings at the ends look like garages. They stand in for streets continuing beyond the map. The model has no driver, projected beams or engine sound.

The production entry grew from 1,133,624 to 1,141,588 bytes (+7,964), with no additional asset requests. The median frame interval was 16.7 ms and p95 was 16.7–16.8 ms across both sets. Median CPU time ranged from 1.1–3.0 ms before and 1.5–2.5 ms on WebGPU / 2.8–3.3 ms on WebGL 2 in the final set. The WebGL 2 arm view rose from 1.1 to 3.3 ms. The captures were display-limited and some ran alongside tests. They measure rendering a held car. Physical phone performance remains unverified.

## Verification

- `node --test tests/sanFranciscoTraffic.test.mjs` passed 6/6. The checks cover deterministic gaps, spawn and retirement, two sprint directions, a stroller and player blocking the road, a 150-second live crowd run, rail clearance, pause, tour and reduced motion. The initial endpoint check failed at 8 m beyond the rails. Both ends now use 9 m.
- `node tasks/evidence/ART_19/live.mjs` used the walking loop in Chrome, paused at X 74.99 for 700 ms, resumed through X 64.95, released pedestrians and returned to the tour without page errors.
- The first parallel test run hit a missing worktree Vite path, a changed development hook and two browser timeouts. Restored the existing development hook and made Vite available locally. The production build and 403 of 404 tests passed on the next parallel run. Caminar read an empty location announcement. All 15 traversal tests passed in isolation, including the keyboard and touch browser test. No timeouts or assertions were relaxed.
- For QA_20, wait at the corner in walking mode with reduced motion off. Test both sidewalks and the center while a car approaches. The player can block the lane indefinitely. A car already in the crossing can stop mid-pass for the player.
