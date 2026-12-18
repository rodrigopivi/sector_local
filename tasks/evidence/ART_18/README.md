# Residents on Calle San Francisco, the forecourt and the park

[Routes and crossings](../../../src/sanFrancisco/walkers.ts) · [Crowd](../../../src/pedestrians.ts) · [District tests](../../../tests/sanFranciscoWalkers.test.mjs) · [Reference ledger](../../SAN_FRANCISCO.md)

## What changed

31 residents now live between the Cathedral passage and the park. They reuse the existing bodies, clothing, gait, family and stroller logic in `crowdSimulation`, and they are appended after the 42 plaza residents.

- **20 walkers.** Each starts at a different point, with a distinct pace of 0.9–1.45 m/s. One pushes a stroller on the cobbles and one in the park. Two adults walk with a schoolchild and one walks with a partner.
- **3 bench sitters** in the park. One sits on the middle eastern bench, which has no room to approach because of the basin.
- **5 standing residents:** two window shoppers and a conversation on the wide right-hand walls, plus one visitor looking up at the church from the atrium.

**Routes.** The 54 routes in `DISTRICT_ROUTES` form one connected network built from `districtPaths`, `districtNavigation().seats` and `walkingSurface`:

| Group | Routes |
|---|---|
| Street | Left sidewalk, centre cobbles and right sidewalk on each block |
| Crossings | A crossing of Moral and of Ugarte for each lane |
| Changing sides | Five rows where residents cross San Francisco near the corners, between the planter rows |
| Passage | A link from the passage, past the open gate |
| Zela | Zela to the fence steps, and Zela to the garden |
| Church | Atrium, door flight, X 75 ramp and Z −449 west ramp |
| Park | Perimeter, aisle and cross walks, the park link with its four steps, and four bench spurs |

The existing junction choice strings these into walks of any length in both directions. Most walkers continue straight at a junction; some turn, cross the street or head into the park.

**Plaza unchanged.** San Francisco residents draw from their own random stream. With the district on or off, every plaza resident follows the same position and heading frame by frame (test 2).

**Behaviour:**
- **Pauses.** Residents pause to look at shop windows, flower beds and the portal, but never at a corner.
- **Curbs.** Before stepping onto Moral, Ugarte or Zela, each resident waits 0.6–1.7 s and looks along the traffic. For Moral that is east, against the one-way flow.
- **Benches.** A park walker who reaches a free bench turns, sits down over 1.6 s, rests for 24–70 s, then rises and walks back to the aisle.
- **Church.** The door flight and the X 75 ramp both end on the landing, where residents look at the closed doors and turn back.

**Terrain:**
- **Shoes.** Shoes take each tread, kerb and ramp using the protagonist's `footSupport`. This applies within 40 m of the camera, or always when there is no camera.
- **Pelvis.** The pelvis eases over each riser in about 90 ms instead of jumping.
- **Children.** A child stands on its own step.

**Families and strollers:**
- **Narrow walk.** Families keep off the narrow left sidewalk, where two people abreast cannot pass a third.
- **Head-on meetings.** If two groups meet head-on and neither moves for a few seconds, one turns back.
- **Strollers.** Strollers use only routes with no riser and no raised kerb. That means the street cobbles and their flush crossings, the park, and the west ramp onto the apron.
- **Church landing.** The landing is too shallow for the existing stroller turning check, so strollers stay on the apron.

**Off-screen residents.** These keep their stride clock but skip the skeleton update. A guided-tour view that reveals one poses it before it is drawn. The draw distance is 110 m in the district and stays 90 m in the plaza.

## ART_19 crossing interface

`crowdSimulation().crossings`, also returned as `pedestrians().crossings` (`window.__residents.crossings` in development), provides the following. ART_19 wires its vehicles to it in `main.ts`.

| Member | Meaning |
|---|---|
| `list` | `CROSSINGS` from `src/sanFrancisco/walkers.ts`: `moral`, `ugarte`, `zela`. Empty when the district is off. |
| `state(id)` | Returns `{id, held, occupied, inRoad, waiting}`. `inRoad` counts residents, children included, inside the conflict area. `waiting` counts residents stopped within 1.2 m of an approach on a route that crosses there. Returns `undefined` for an unknown id or with the district off. |
| `hold(id, on)` | While on, residents stop at the curb before the conflict area. Anyone already on the carriageway finishes crossing. Release resumes crossing within a second. |

Each `CrossingInfo` has these fields:
- `road`: the cross-street carriageway between its curbs along the whole playable arm. For Moral that is X 46.1–90.1, Z −188.3 to −182.3.
- `conflict`: the carriageway between San Francisco's building lines, X 60.1–76.1 at Moral.
- `traffic`: for Moral, `{oneway:true,direction:{x:-1,z:0}}`. Ugarte and Zela have no traffic.
- `approaches`: six curb waiting spots at Moral and Ugarte, three lanes on each side, 0.6 m from the curb. Each has `lane`, `edge` (`near`/`far`), `x`, `z`, and a `yaw` facing across the carriageway.

**Suggested yielding for ART_19.** A vehicle should:
1. call `hold('moral', true)` when its stopping distance reaches the conflict area;
2. wait until `state('moral').inRoad === 0`;
3. pass;
4. release the hold.

Residents treat the player and parked props as before. Vehicles are not implemented.

## Views

Matched poses use seed 33, 960 × 540, vertical FOV 56°, low texture mode and headless Chrome. Residents walk live (`__residentsLive`) for 2.5 s before each 2 s sample, so they are not frame-identical between renderers. "Before" is `be041f7`; "after" is the branch.

| View | WebGPU before | WebGPU after | WebGL 2 after |
|---|---|---|---|
| First block from the passage | [Before](views/before-1-first.jpg) | [After](views/after-1-first.jpg) | [GL](views/after-gl-1-first.jpg) |
| Moral corner | [Before](views/before-1-moral.jpg) | [After](views/after-1-moral.jpg) | [GL](views/after-gl-1-moral.jpg) |
| Second block | [Before](views/before-1-second.jpg) | [After](views/after-1-second.jpg) | [GL](views/after-gl-1-second.jpg) |
| Third block to the church | [Before](views/before-1-third.jpg) | [After](views/after-1-third.jpg) | [GL](views/after-gl-1-third.jpg) |
| Back toward the Cathedral | [Before](views/before-1-back.jpg) | [After](views/after-1-back.jpg) | [GL](views/after-gl-1-back.jpg) |
| Church forecourt | [Before](views/before-1-church.jpg) | [After](views/after-1-church.jpg) | [GL](views/after-gl-1-church.jpg) |
| Park entrance | [Before](views/before-1-park.jpg) | [After](views/after-1-park.jpg) | [GL](views/after-gl-1-park.jpg) |
| Benches | [Before](views/before-1-bench.jpg) | [After](views/after-1-bench.jpg) | [GL](views/after-gl-1-bench.jpg) |
| Plaza de Armas | [Before](views/before-1-plaza.jpg) | [After](views/after-1-plaza.jpg) | [GL](views/after-gl-1-plaza.jpg) |
| Rainy night, first block | [Before](views/before-4-first.jpg) | [After](views/after-4-first.jpg) | [GL](views/after-gl-4-first.jpg) |
| Rainy night, third block | [Before](views/before-4-third.jpg) | [After](views/after-4-third.jpg) | [GL](views/after-gl-4-third.jpg) |
| Rainy night, forecourt | [Before](views/before-4-church.jpg) | [After](views/after-4-church.jpg) | [GL](views/after-gl-4-church.jpg) |
| Rainy night, park | [Before](views/before-4-park.jpg) | [After](views/after-4-park.jpg) | [GL](views/after-gl-4-park.jpg) |

**Critique against references 04–18:**
- **Busy street, not crowded.** The empty street now reads as a pedestrian street in use. 6–10 people are in view per block, spread over both sidewalks and the cobbles, with nobody walking in step.
- **Moral corner.** It is mostly empty at this instant. Residents cluster at the curbs only briefly.
- **Park.** It shows one resident resting on a bench beside the seated pair, and the stroller on the perimeter.
- **Forecourt.** It stays quiet, with one or two people by the railings or on the steps.

**Problems:**
- **Distance.** At 540p most residents are 20–60 m away and only a few pixels wide. Nobody is close enough to judge the bench descent or the shoes on the steps.
- **Night.** At rainy night the figures are dark against the cobbles. They carry no umbrellas, unlike the passage diners in 17–18.
- **Missing details.** No dogs and no bags.
- **Repeated faces.** Faces repeat those of the plaza residents, because only 42 portraits and two child portraits exist. Within the district, every adult face is unique.

The test suite covers what the screenshots cannot show: shoes on the treads, seated hips at the bench height, and continuous steps.

Reproduce with `node tasks/evidence/ART_18/views.mjs <tag> <root> <gpu|gl>`. Use a `git archive be041f7` copy with `node_modules` linked as the root for "before". Run the four passes one after another; concurrent browsers contend for shader compilation.

## Performance and bytes

| | Before | After |
|---|---|---|
| Entry bundle | 1,123,643 B (350,999 gzip) | 1,133,527 B (354,925 gzip), **+9,884 B (+3,926 gzip)** |
| New downloads | – | none (same `residents.bin` and atlases) |
| Residents | 42 | 73 |

Draws are the median per frame, shown as before → after:

| View | WebGPU | WebGL 2 | Residents shown |
|---|---|---|---|
| First block, day | 75 → 95 | 75 → 95 | 0 → 8 |
| Moral | 60 → 78 | 60 → 78 | 0 → 7 |
| Second block | 56 → 74 | 56 → 74 | 0 → 7 |
| Third block | 49 → 65 | 49 → 65 | 0 → 7 |
| Back toward the Cathedral | 182 → 200 | 182 → 200 | 0 → 7 |
| Forecourt | 36 → 41 | 36 → 41 | 0 → 2 |
| Park | 33 → 46 | 33 → 46 | 0 → 6 |
| Benches | 29 → 37 | 29 → 37 | 0 → 4 |
| Plaza de Armas | 163 → 163 | 161 → 161 | 12 / 11 unchanged |
| First block, rainy night | 134 → 184 | 76 → 101 | 0 → 10 |
| Park, rainy night | 53 → 73 | 34 → 46 | 0 → 5–6 |

Each visible resident costs two draws. At rainy night on WebGPU the reflection pass draws them again.

**Frame timing.** The median and 95th-percentile frame intervals stayed at 16.7 ms everywhere, which is the display limit in this harness. Median main-thread time per frame rose from 2.0–3.2 ms to 2.6–3.5 ms.

**Memory.** Sampled JS heap rose by about 40–70 MB on WebGPU and 0–30 MB on WebGL 2. This is 31 more skinned meshes plus the district navigation, and it includes the harness.

**Simulation cost.** In Node, the whole crowd steps in about 0.5 ms per 60 Hz frame.

All figures are headless measurements on this machine. No physical phone or laptop GPU was measured. See [before](views/before.json), [after](views/after.json), [before GL](views/before-gl.json) and [after GL](views/after-gl.json).

## Checks

- `npx tsc --noEmit` is clean.
- `tests/sanFranciscoWalkers.test.mjs` passes 9/9.
- `tests/pedestrians.test.mjs` passes 25/25. Its plaza-only count assertions now name the plaza crowd: either `crowdSimulation({district:false})` or a `!p.district` filter. Cart disposal counts strollers.
- `npm test`: 390/390 pass, including the production build ([npm-test.txt](npm-test.txt)). The "# failed 1 WebGL 2" line is a scenario label from the fallback test, not a failure.

**District tests:**
- Every route clears colliders by at least 0.35 m at its maximum side offset.
- Every route matches the player floor exactly, and none enters the church.
- Step-free routes never change by more than 2 cm per 10 cm.
- The network is connected.
- A 900 s run shows both directions on all nine block lanes, passage → Moral, a corner crossing into another block, and Zela → bench.
- A 240 s run at 60 Hz:
  - no jumps, and no resident inside a collider (seated residents excepted);
  - no overlap below 0.45 m;
  - no unexplained stall over 8 s.
- Children stay within 1.4 m of their adult, and strollers only ever use step-free routes and clear everyone.
- Each of 12 Moral entries in 300 s followed a curb wait.
- Hold, clearing and release work.
- Player avoidance, evacuation within 11–12 s while watched, restore, and rising from a bench before leaving all work.
- Rendered checks: ankles above the treads, seated hips at the bench height, distinct strides, and frozen guided-tour frames.

## Limitations

- **Bench seating.** The bench descent slides the root 0.75 m while the legs fold. There are no step-back animations.
- **No overtaking.** Walkers keep right and never overtake. A blocked walker turns back after a few seconds instead.
- **Zela kerb.** It is a 9.5 cm sloped kerb with no dropped section, so the park stroller never leaves the park and apron. The street stroller never enters the park.
- **Stroller turning.** Strollers cannot turn on the church landing.
- **Repeated faces.** District faces repeat the plaza portraits, and the two schoolchildren reuse the two child portraits.
- **Busy period.** The crossing-hold test places two residents at Moral directly, because a 40 s window can pass with nobody arriving there.
- **ART_19 wiring.** Holds are only reachable through the simulation object until ART_19 wires them.
- **Headless only.** No physical device timing.

## Proposed card update

Tick all three acceptance boxes. Evidence line:

> 2026-12-18 • COMMIT • 31 San Francisco residents (20 walkers incl. two strollers, two schoolchildren and a couple; 3 bench sitters; 5 standing) on 54 connected street, crossing, forecourt and park routes; plaza crowd frame-identical with the district off. Curb waits at every crossing, `crossings.state/hold` for ART_19 at Moral. Shoes on treads and kerbs, children on their own step, strollers only on step-free routes, nobody past the church landing. Draws +8 to +20 per view (+50 WebGPU rainy night), frames 16.7 ms median both renderers, +9.9 KB entry bundle. District tests 9/9, pedestrians 25/25, npm test. Headless only.
