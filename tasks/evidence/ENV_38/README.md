# Calle San Francisco in the playable scene

[Route](../../../src/sanFrancisco/route.ts) · [Integration checks](../../../tests/sanFranciscoIntegration.test.mjs) · [Reference ledger](../../SAN_FRANCISCO.md)

## What changed

The scene now builds the six street faces, furniture, church and garden together. A house, its window panes and corner returns share a level foundation on the downhill side. The curb conceals the uphill joint. Returns sit 3 mm lower to separate corner trim. Church rails and stair geometry replace the study walls. The ground sampler, follow camera and player consult the same apron heights. Rain takes the surface at each drop and retains the dry fixture pools.

| View | Previous | Afternoon | Wet dusk | Rainy night |
|---|---|---|---|---|
| First block | [Study](baseline-1-first.jpg) | [Tarde](final-1-first.jpg) | [Ocaso](final-2-first.jpg) | [Noche](final-4-first.jpg) |
| Second block | [Study](baseline-1-second.jpg) | [Tarde](final-1-second.jpg) | [Ocaso](final-2-second.jpg) | [Noche](final-4-second.jpg) |
| Church approach | [Study](baseline-1-street.jpg) | [Tarde](final-1-street.jpg) | [Ocaso](final-2-street.jpg) | [Noche](final-4-street.jpg) |
| Park | [Study](baseline-1-park.jpg) | [Tarde](final-1-park.jpg) | [Ocaso](final-2-park.jpg) | [Noche](final-4-park.jpg) |

[Gate](final-1-gate.jpg) · [Doors](final-1-door.jpg) · [Looking back](final-1-reverse.jpg) · [WebGL street](gl-1-street.jpg) · [WebGL park](gl-4-park.jpg)

The pointed windows and low shops vary the first block. The rhythm of the timber boxes and grilles now follows 04–10. Trees partially cover the tower from the left, and haze still reduces its contrast from the passage. The porch and iron doors are easier to read up close. The red boxes look freshly painted compared with the photographs, and the park canopy is more uniform. The first combined review exposed dark lamp glass and blank returns. Compare the [early park](combined-2-park.jpg) and [side wall](combined-1-reverse.jpg) with the later views. The grid of the drains and thin grilles lose definition with distance. No obvious flashing across the [20 cm](final-shift-0.2.jpg) and [10 cm](final-shift-0.1.jpg) offsets. The park and lateral detailing remain estimates.

## Resident handoff

Use districtPaths in route.ts. It includes the layout routes and park-circuit. Access the six seat centres and yaw via districtNavigation().seats. A seated character faces local +Z rotated by yaw. Approach the centre from 1.4 m in front. The basin limits the gap at the middle eastern bench. Use the west ramp at Z −448 for a stroller and approach the church landing from X 75. Reserve the door flight for pedestrians. The render scene registers the same footprints used by traversal. The 62 planters, 12 poles, gate lantern, 6 park lamps and 6 benches are separate from the original passage tables. No new residents or vehicles in this card.

## Inspection

Run `node tasks/evidence/ENV_38/views.mjs review . gpu` and repeat with a fresh tag and gl. Use the pre-integration source as root for the [baseline](baseline.json). The review camera is available in development only. Seed 33, 960 × 540, vertical FOV 56°, low texture mode, headless Chrome. [WebGPU](final.json) and [WebGL 2](gl.json) include poses, frame intervals and JS heap samples. These are not physical phone or graphics memory measurements.

The entry bundle changed from 1,093,260 to 1,123,643 bytes (+30,383 before compression). No downloaded textures were added. One generated 208 × 784 single-channel map uses 163,072 bytes before driver overhead. Dry afternoon draws on WebGPU changed from 43 to 65 in block one, 36 to 56 in block two, 31 to 46 near Zela and 27 to 30 inside the park. Wet night at Zela increased from 48 to 79 with the reflection pass. WebGL 2 used 47 at that pose. Sampled peak JS heaps were 422 MB and 389 MB respectively, including the application and review harness.

Median steady frame intervals were about 16.7 ms. The worst recorded arrival interval was 50 ms on WebGPU and 316.7 ms on WebGL 2. These jumps between poses include shader warmup. Weather changes and cold startup are separate from the steady samples. Concurrent headless browser runs exceeded the 30 s WebGL 2 timeout. Serial checks are reported separately. Culling the district behind the Cathedral reduced linked programs in the initial view from 382 in the study to 368. Fixed-size instance buffer padding did not reduce this count and was discarded. The street and park poses above are outside the cull region. The original plaza captures predate that change.

Append `square` as the last argument to repeat the three post-cull checks. [Plaza before](baseline-1-plaza.jpg) and [after](square-1-plaza.jpg) preserve the fountain, lamps and Cathedral silhouette. Pigeon poses differ. WebGPU and WebGL 2 both recorded 151 draws in the square, 84 at the gate and 46 at Zela. See [WebGPU](square.json) and [WebGL 2](fallback.json).

The [production startup summary](startup.json) records four cold loads with zero browser errors and a conservative maximum of 18,985,272 bytes. Time to control was 3.3–7.7 seconds in this run. The 30 MB gate passed. Timing varied considerably during earlier shader compilation runs.

The complete sequential build and suite passed 380/381. The interaction assertion saw a blank location message on pause. A separate run of all 16 plaza and traversal tests passed, and the isolated Caminar test passed again after the startup and final camera checks. Keep the intermittent HUD timing failure and cold WebGL stalls in QA_20. No timeouts were raised. No physical phone was tested.
