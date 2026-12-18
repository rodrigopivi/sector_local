# ART_11 • Wind in both plazas

18 December 2026, based on 8cfcd77 including ENV_44 and CORE_10.

[Open the slow-motion viewer](views/review.html) locally. Select the plaza, renderer and light. The player shows seven captured poses 0.2 simulation seconds apart, playing forward and backward at half speed. Sin movimiento shows the rest pose. The WebP previews are for visual review. The [WebGPU](gpu.json) and [WebGL 2](gl.json) measurements include SHA-256 hashes of the original lossless PNG captures.

## Motion and review

The shared leaf material moves with two travelling waves in plaza coordinates. Palm blade displacement starts at zero at the stalk and peaks below 11.5 cm. Leaves below 8 cm local height stay still, hedge movement stays below 1.4 cm and mature canopies below 6 cm. The same material serves the street planters. Trunks, stems, ground, furniture and collision data are unchanged. The wind uses the existing frame clock, ramps up for a second, stops on pause and returns to rest under reduced motion.

- In the plaza close view the outer fronds move independently against the sky. The stem and central crown stay aligned. At night the silhouette is easier to follow against the lit Cathedral than against the dark sky.
- In San Francisco the movement reads most clearly at the crown edges and against the far walls. Hedge motion is subtle at walking distance. The change keeps the dense, clipped shapes of the shared garden kit. There is no moving trunk or visible movement of the kerb.
- Both renderers retain leaf gaps and stable rest silhouettes. The existing cached shadows stay fixed under a stationary camera. Tiny leaf tip movements can therefore diverge from the shadow edge. This avoids three new shadow passes per frame.

## Checks

Run `node tasks/evidence/ART_11/check.mjs fresh-tag` from the repository root. One headless Chrome process at a time, seed 33, Low, 960 × 600, FOV 62°, Amanecer and Noche. Camera coordinates are in the reports. The helper freezes the game tick and advances only the wind for the pose sequences. The first trial compared immediately on stopping and the first pair differed. The final procedure includes one settling render after freezing, then compares two reduced frames and two held frames at the last wind pose. All eight views had seven distinct poses and exact repeated PNGs within each renderer. No cross-renderer pixel equality is assumed.

Live and reduced runs each sampled at least 80 frames per view before freezing. Median intervals were 16.7 ms and p95 at most 16.8 ms on both paths. Draws were identical at 62 for the park and 178 for the palm view. Median CPU callback time ranged from 2.2 to 3.2 ms live and 2.4 to 3.2 ms reduced. Both modes use the same shader. The display cap limits GPU conclusions. No physical phone was measured.

The entry grew from 1,147.77 to 1,148.25 kB, gzip 362.65 to 362.83 kB. No new runtime assets. The leaf texture check matched the ENV_21 A pixels and orientation. Focused wind tests passed 3/3 and npm test passed 436/436.
