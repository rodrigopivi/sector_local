# ANIM_06 • Plant feet on steps and pavement

Base e334c1a. Each shoe now rests on the step, curb or paving under it instead of on the movement capsule's height. The pose call, movement root, camera and collision behaviour are unchanged.

## Integration with Calle San Francisco

Iris tested 10d1e8d on e334c1a. The captures, costs and original logs below describe that branch. After ENV_33 landed, its first sampler returned −0.01 m at X 71.8, Z −130 where movement returned 0.085 m. The coordinator reproduced this with the original grid test on 311e908 and moved the read-only sampler to [traversal.ts](../../../src/traversal.ts). Placement and movement now share districtFloor and plazaHeight. The sampler still excludes portal flights and never selects a collision floor.

The [combined tests](../../../tests/footPlant.test.mjs) add 43 samples across the former rail, street, sidewalks, crossings, church apron and park. The contact.mjs output on the integrated code matched contact-branch.json byte for byte. See the [card](../../done/ANIM_06_PLANT_FEET.md) for combined suite results.

## Original branch implementation

- **[`src/footPlant.ts`](../../../src/footPlant.ts): read-only ground.** It repeats the street-level part of `createTraversal`'s height rules from the same exported layout data (passage floor, Cathedral nave and door steps, galleries, forecourt, corners, lawns, plaza). It doesn't select floors or touch collision. A test compares it with `createTraversal` at 6,288 points, including dense lines over every door riser, and requires exact agreement. Portal stair flights return `undefined`, so the existing CORE_08 stair solver keeps them.
- **Only on known ground.** Placement runs only while the ground under the root equals the root's own height, which means the character really stands on ground this sampler knows. Upper arcade floors, synthetic test poses and ground added later (for example ENV_33's San Francisco) fall back to the previous flat-ground legs exactly.
- **[`src/gait.ts`](../../../src/gait.ts): two read-only fields per foot.** It now exposes where a swinging foot will land (`land`, plus `ahead`, the distance the body still travels before contact) and the swing progress (`swing`). Gait timing and outputs are unchanged, and its tests pass unmodified.
- **[`src/protagonist.ts`](../../../src/protagonist.ts): placement in `pose`.**
  - **Planted shoe:** it rests on the highest of its heel, ball and toe samples. On a straight slope it follows the slope's pitch. Its height is kept in world terms, so when traversal lifts the root a whole riser in one frame, the planted shoe doesn't move.
  - **Swinging shoe:** it travels from its lift-off height to its predicted landing height, never below the surface under it. It may lower at up to 3 m/s past a step edge; rising is immediate.
  - **Airborne shoe:** it only rises if it would pass into a step.
  - **Pelvis over a step:** when the root snaps over a riser or curb, the pelvis holds and catches up over 110 ms when walking, down to about 30 ms at a sprint.
  - **Pelvis and a lower foot:** a planted shoe ahead on a lower step lowers the pelvis over the stance knee. The pelvis eases toward a swinging or still-settling shoe. A trailing shoe left on a lower step crouches the body at most 8 cm, then rises onto its toe as at toe-off.
  - **Knee limit:** a swinging knee folds at most 2.35 rad (135°). Flat running peaks at 2.21 rad.

## Contact error per foot

The scripts run on the real `createTraversal`, 60 Hz, with no browser: [contact.mjs](contact.mjs), results in [contact-base.json](contact-base.json) and [contact-branch.json](contact-branch.json). Base and branch are measured against the same ground. For each frame the heel, ball and toe of both soles are compared with the ground under them.

| Route | Sinking below the ground, base → branch | Support shoe hover, worst | Frames with no shoe down | Largest pelvis change per frame | Largest knee bend |
| --- | --- | --- | --- | --- | --- |
| Central steps up, walking | 115 → 1.2 mm | 31.6 → 1.1 mm | 1.0 → 0% | 116.6 → 19.1 mm | 1.33 → 1.82 rad |
| Central steps down, walking | 109.7 → 1.0 mm | 74.0 → 19.5 mm | 2.0 → 1.5% | 114.5 → 24.5 mm | 1.38 → 1.52 rad |
| Lateral steps, both doors, both directions, walking | Same as central | | | | |
| Central steps up, running | 229.3 → 0.1 mm | 78.4 → 174.2 mm* | 9.6 → 14.3%* | 126 → 59.6 mm | 2.21 → 2.35 rad |
| Central steps down, running | 115 → 0.1 mm | 78.4 → 95.0 mm* | 11.8 → 11.4%* | 120 → 54.2 mm | 2.21 → 2.35 rad |
| ANIM_02 side run, D held 40 frames | 0 → 0 | 175 → 188 mm* | 20.4 → 19.7%* | 190.8 → 89.9 mm | 2.22 → 2.35 rad |
| Flat plaza, walk then run | 0 → 0 | identical | identical | identical | identical |

\* A run has flight phases with both shoes off the ground: 30% of frames on flat paving. Hover figures for runs show that, not contact error.

- **Lateral doors:** they give the same figures as the central door, because their steps are identical.
- **Coming down, walking:** the worst hover, 19.5 mm on 1.5% of frames, is a shoe touching down just past a step edge. The walking stride doesn't line up with the 48 cm treads, so the heel is still over the nosing above at contact, and the shoe settles onto the lower tread over a few frames. Fitting the stride to the treads, as CORE_08 does for the portal flights, would remove it.

## Visual review

All captures are 1280 × 720 headless Chrome on a dev server, 60 Hz stamped frames, seeded randomness. The script [capture.mjs](capture.mjs) places the character side-on to each door with the development walk hook and walks it with A or D, so the camera looks along the steps. Each sheet shows base (top) against branch (bottom) at the same frames.

| Sequence | Matched sheet | Animation, base / branch |
| --- | --- | --- |
| Central steps up | [sheet](stills/central-up.jpg) · [shoes close up](stills/central-up-feet.jpg) | [base](stills/base-webgpu-central-up.webp) / [branch](stills/branch-webgpu-central-up.webp) |
| Central steps down | [sheet](stills/central-down.jpg) · [shoes close up](stills/central-down-feet.jpg) | [base](stills/base-webgpu-central-down.webp) / [branch](stills/branch-webgpu-central-down.webp) |
| Lateral left up and down | [up](stills/lateral-left-up.jpg) · [down](stills/lateral-left-down.jpg) | [base](stills/base-webgpu-lateral-left-up.webp) / [branch](stills/branch-webgpu-lateral-left-up.webp) |
| Lateral right up and down | [up](stills/lateral-right-up.jpg) · [down](stills/lateral-right-down.jpg) | [base](stills/base-webgpu-lateral-right-down.webp) / [branch](stills/branch-webgpu-lateral-right-down.webp) |
| Running up the central steps | [sheet](stills/central-run-up.jpg) | [base](stills/base-webgpu-central-run-up.webp) / [branch](stills/branch-webgpu-central-run-up.webp) |
| Jump landing on the first tread (0.198 m) | [sheet](stills/central-jump.jpg) | [base](stills/base-webgpu-central-jump.webp) / [branch](stills/branch-webgpu-central-jump.webp) |
| ANIM_02 side run, D held 40 frames | [sheet](stills/curb.jpg) | [base](stills/base-webgpu-curb.webp) / [branch](stills/branch-webgpu-curb.webp) |
| WebGPU against WebGL 2, branch | [central up](stills/central-up-renderers.jpg) | [up](stills/branch-webgl2-central-up.webp) · [down](stills/branch-webgl2-central-down.webp) · [curb](stills/branch-webgl2-curb.webp) |

**What the captures show:**
- **Going up:** on base, the front shoe sinks into the next tread and the rear shoe cuts into the riser, so only half of each sole is visible. On the branch, each shoe rests on its tread with the full sole showing, and the swinging knee rises higher to clear the nosing.
- **Coming down:** on base, the trailing shoe sinks into the tread above. On the branch it stands on top while the leading shoe reaches down.
- **Pelvis:** on base, the pelvis jumps a riser in one frame. On the branch it moves smoothly.
- **Renderers:** WebGPU and WebGL 2 match.

**The ANIM_02 curb.** With D held for 40 frames, the movement capsule now climbs the lawn bed's 17.5 cm curb at X 8.4, which traversal allows. The branch puts each shoe on the curb top as it crosses. The original overlap no longer appears. Whether the lawn should be walkable is a traversal question, outside this card.

## Knee limits

- **Walking:** the knee peaks at 1.82 rad going up the steps and 1.52 rad coming down, against 1.33 and 1.38 rad on base, where the shoes went through the steps.
- **Running:** a swinging knee is capped at 2.35 rad (135°). A swinging shoe lowered by the cap never goes below the surface under it.
- **No hyperextension:** knee bend is never negative. Tests check every frame of every sequence.

## Cost

[measure.mjs](measure.mjs) alternates base and branch production builds in ABBA order. Each run is 60 frames standing and 60 walking on the plaza, motion enabled, with every frame sampling the ground under both shoes. Results are in [measure.json](measure.json). These are headless results on an M4 Max, not phone measurements.

- **WebGPU:** 60 fps for both builds, standing and walking. Draws unchanged: 198–200 standing, 509–512 walking. Callback medians while walking:

  | Build | First run | Second run |
  | --- | --- | --- |
  | Base | 8.7 ms | 7.9 ms |
  | Branch | 8.1 ms | 8.2 ms |

- **Touch:** 30 fps for both builds. Walking callback medians:

  | Build | First run | Second run |
  | --- | --- | --- |
  | Base | 9.4 ms | 7.6 ms |
  | Branch | 7.1 ms | 6.9 ms |
- **WebGL 2:** noisy in this session for both builds, 38.7–46.3 fps walking, so it doesn't separate them.
- **Standing p95:** individual standing p95 values ranged 3.5–10.1 ms across both builds. Base touch reached 8.7 ms. In Node, both builds request the same 397 shadow refreshes in 3,600 idle frames.
- **`pose()` itself:** it costs 0.03 ms more per frame standing (0.0015 → 0.030 ms) and 0.028 ms more walking, including the ground samples.
- **Bundle:** main JS grows from 1,065,556 to 1,069,851 B (+4,295 B; gzip 327,772 → 329,395). No new assets.

## Tests

- **Foot placement:** [`tests/footPlant.test.mjs`](../../../tests/footPlant.test.mjs) passes 12/12. It covers:
  - the sampler matching traversal;
  - both feet up and down the central and both lateral door steps, with hover, pelvis and knee limits;
  - running up and down with the 135° cap;
  - a jump landing on a step;
  - flat paving keeping bit-identical bone transforms;
  - the ANIM_02 side run;
  - the slope, step and other-floor rules of the support helper.
- **Focused set:** the foot placement, gait, jump, turn, follow, portal stair, idle and pedestrian tests pass 100/100 ([focused-test.txt](focused-test.txt)).
- **Full suite:** `npm test` passes 341/341 ([npm-test.txt](npm-test.txt)). The `# failed 1 WebGL 2` line in it is a scenario label from the renderer fallback test, not a failure.

## Limits and coordination

- **Shared ground sampler.** The sampler copies traversal's street-level rules, and a test fails if they drift apart. When ENV_33 adds San Francisco heights to traversal, both should read one shared function. The proposed signature, which needs a decision on `src/traversal.ts`, which this card didn't touch:

  ```ts
  export function groundHeight(p:{x:number,z:number}):number|undefined
  ```

  It would return the street-level height with no floor selection, or `undefined` on a portal flight. Until then, new ground falls back to flat legs and doesn't misplace them.
- **Stride and treads.** The stride isn't fitted to the Cathedral's 48 cm treads, so coming down the steps a shoe sometimes touches down with its heel over the nosing and settles onto the lower tread over a few frames.
- **Foot rotation.** Shoes don't twist to follow a step edge, and they rest level across a riser.
- **Not checked:** no physical phone or hardware GPU measurements were taken.
