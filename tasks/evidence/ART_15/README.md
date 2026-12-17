# ART_15 • Café guests in the Pasaje de la Catedral

17 December 2026 · [Visual references](../../../references/pasaje/README.md) · [Resident assets](../ART_14/README.md) · [QA_19 observation](../QA_19/README.md)

Four pairs and one person on their own occupy nine of the existing chairs at five sheltered tables. The passage uses the remaining nine faces from ART_14, bringing the total to 40 distinct residents. Guests glance at passersby, alternate a raised hand with a listening nod, and look down at the place settings. The solo guest has a longer downward glance. Reduced motion softens these gestures and the tour holds the pose. On evacuation, diners pivot toward the aisle and leave their chairs. Restore returns them to their original seats.

## Matched views

| Camera | Before | After |
| --- | --- | --- |
| WebGPU daylight, Santa Catalina end | [Empty](before/webgpu-day-west.jpg) | [Pair](webgpu-day-west.jpg) |
| WebGPU wet night, Santa Catalina end | [Empty](before/webgpu-night-west.jpg) | [Pair](webgpu-night-west.jpg) |
| WebGL 2 daylight, Cathedral side | [Empty](before/webgl2-day-wall.jpg) | [Pair](webgl2-day-wall.jpg) |
| WebGL 2 wet night, down the lane | [Before](before/webgl2-night-lane.jpg) | [After](webgl2-night-lane.jpg) |
| Touch, reduced motion | [Before](before/touch-day-west.jpg) | [After](touch-day-west.jpg) |

Also see the [centre](webgpu-day-centre.jpg), [solo guest](webgpu-day-solo.jpg), [San Francisco end](webgpu-day-east.jpg) and [wet lane](webgpu-night-lane.jpg). Like photos 2 and 3, the occupied places sit under pale canvas along the edges of the pedestrian route. The cups, plates and food provide scale. Activity is deliberately sparse and unsurveyed. The fixed expressions and rigid fingers remain noticeable at table height. Hands gesture without grasping the cups. At night the lit furniture reads more clearly than faces, which receive the general street lighting.

## Verification

The 51 focused tests cover pedestrian behaviour, passage and Cathedral loop. New checks cover unique seats and faces, the approach to each place, opposite turn timing, reduced gestures, clearance after standing and restoration. The departure uses the grouped table footprint and a procedural turn. No chair movement or changes to player collision were introduced.

Run `node tasks/evidence/ART_15/review.mjs` from the root. The before captures used an isolated copy of 4b08aae and the same west, wall, lane and east cameras. After captures used 1f75688. The solo and centre views are after-only. Development cameras keep walkers active, so people may cross the view at different times. Profiles use dry Amanecer and rainy Noche, 1280 × 720 High or 844 × 390 Low with reduced motion and emulated touch. All timings are headless Chrome samples, with no physical phone test.

The production entry grew from 1,046,153 to 1,047,798 bytes (+1,645). No new runtime files are downloaded. The table below uses 90-frame samples looking along the lane. Draw counts are snapshots and vary as walkers move.

| Profile | Light | Mean ms before → after | CPU mean ms | Draws | P95 ms after |
| --- | --- | ---: | ---: | ---: | ---: |
| [webgpu before](before/webgpu.json) · [after](webgpu.json) | day | 16.67 → 16.67 | 2.43 → 2.44 | 80 → 95 | 17.20 |
| [webgpu before](before/webgpu.json) · [after](webgpu.json) | night | 16.67 → 16.68 | 3.18 → 3.23 | 139 → 169 | 17.20 |
| [webgl2 before](before/webgl2.json) · [after](webgl2.json) | day | 16.67 → 16.67 | 2.51 → 2.53 | 80 → 95 | 17.80 |
| [webgl2 before](before/webgl2.json) · [after](webgl2.json) | night | 16.66 → 16.66 | 2.58 → 2.64 | 79 → 94 | 17.80 |
| [touch before](before/touch.json) · [after](touch.json) | day | 33.32 → 33.34 | 3.00 → 4.33 | 90 → 105 | 36.20 |
| [touch before](before/touch.json) · [after](touch.json) | night | 33.34 → 33.34 | 3.65 → 3.65 | 89 → 104 | 35.30 |
