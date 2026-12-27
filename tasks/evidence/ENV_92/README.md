# ENV_92 • Plaza grass

The fountain lawn now has a sloping irregular edge, short blades and patches of soil at the roses. The 14 raised beds have subtle relief and ground colour variation around trees and palms. Their outlines, kerbs, navigation and planting coordinates are unchanged. The geometry uses visual estimates, including grass height. The existing [CC0 grass texture](../../../assets/README.md) supplies detail at two scales.

[Close view before](before/gpu/edge.jpg) · [After](after/gpu/edge.jpg) · [Roses before](before/gpu/corner.jpg) · [After](after/gpu/corner.jpg) · [Wide view](after/gl/wide.jpg) · [Raised beds](after/gl/beds.jpg) · [Wet night](after/gl/wet.jpg)

The new edge removes the regular sawtooth in the close view. Compared with the garden reference discussed in [ENV_20](../ENV_20/README.md), the uneven border now has more depth and the ground shows less orange. The small tufts are still individually visible from a low angle. The raised beds use texture and surface relief alone. San Francisco retains its original lawn material. The simpler shared palm blades, flower heads and furniture also apply wherever those models are reused. The links look slightly more angular close up.

## Cost

| Main plaza garden | Before | After |
|---|---:|---:|
| Ground including paving | 7,777 | 30,321 |
| Palm triangles | 245,224 | 199,528 |
| Furniture including chains and planters | 182,512 | 146,928 |
| Roses | 12,704 | 7,072 |
| Other trees and hedges | 58,552 | 58,552 |
| Total triangles including instances | 506,769 | 442,401 |
| Meshes | 38 | 38 |
| Geometry array bytes before packing | 6,611,734 | 6,563,526 |
| Startup chunk bytes, gzip level 6 | 1,355,258 | 1,357,123 |

The [budget test](../../../tests/env_92.test.mjs) counts each geometry once for memory and every instance for triangles. No extra texture downloads. Short blades share the central surface draw. Only the tips respond to the existing wind clock, which stops for reduced motion. Wetness darkens the turf and lowers roughness without a reflection pass.

## Checks

The [review script](review.mjs) ran in the browser queue with production builds from 10010bbc and the candidate. It changes two camera positions in the browser response only. The other poses use the regular tour. Run with node tasks/evidence/ENV_92/review.mjs OUTPUT DIST through the queue. Chrome 159, 960 × 600, DPR 1, reduced motion. The raw samples give draw calls, CPU milliseconds and frame intervals in milliseconds. Each pose includes 20 frames and 19 intervals.

| View | WebGPU draws both builds | WebGL 2 draws both builds | WebGPU median ms before / after | WebGL 2 median ms before / after |
|---|---:|---:|---:|---:|
| Corner | 73 | 73 | 16.7 / 16.7 | 16.7 / 16.7 |
| Edge | 119 | 119 | 16.7 / 16.6 | 16.7 / 16.7 |
| Wide | 146 | 146 | 16.7 / 16.9 | 16.7 / 16.7 |
| Beds | 177 | 177 | 16.7 / 16.6 | 16.7 / 16.7 |
| Wet | 168 | 74 | 16.7 / 16.6 | 16.7 / 16.7 |

These short headless comparisons include frame pacing and do not establish hardware speed or mobile performance. No browser errors. The production build passed with the large chunk warning. Affected tests passed 335 with one optional body reproduction skipped. Both queued smoke tests and ten focused garden, vegetation and rain checks passed.
