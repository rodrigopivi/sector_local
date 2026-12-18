# ENV_40 · Sloping streets and level terraces

[Card and tested revision](../../done/ENV_40_GRADED_APPROACHES.md) · [Profiles](../../../src/elevations.ts) · [Paving](../../../src/terraces.ts) · [Contact and route checks](../../../tests/elevations.test.mjs)

## Reading the photographs

The owner supplied 13 local files in uneven_floor. The originals stay outside the repository. All dimensions, directions of fall and locations below are provisional. The photos establish the architectural treatment but lack survey levels.

- **Cathedral.** 137543 and images show a short central approach below long steps. Catedral_Arequipa and Façana show the raised platform and the street meeting the side arches. Images (2) and (3) show different amounts of exposed base. The nave and its pews move together by 0.72 m. The western gate has six exposed risers. The sloped eastern landing covers three of them. The extra three central steps are shallower than in the photos and the game retains the existing three open entry routes.
- **Pasaje.** Images (4) shows two flights with level paving between them, beside an uninterrupted incline. The lane drops 0.60 m toward Santa Catalina between X −20.5 and −29. The two three-step flights occupy the middle 2.76 m with smooth flanks. One café table was removed and a pot relocated to leave the slope clear. The photos show plainer walls and less terrace furniture.
- **San Francisco.** Images (1), images copy, the two WebP files and sf_stairs show a level enclosure, long courses turning toward the garden and fewer visible risers uphill on Zela. Five 12 cm courses wrap the corner. A rising pavement covers the lower ones toward the east. A sloping garden path joins the upper opening behind the rail. The rendered monument and church are still the ENV_33 study. The ENV_36 builder now uses the new terrace height and side rail for ENV_38.

## Matched views

| Place | Original | Updated |
| --- | --- | --- |
| Cathedral | [Front](before-1-front.jpg) | [Front](after-1-front.jpg) |
| Santa Catalina | [West](before-1-west.jpg) | [West](after-1-west.jpg) |
| San Francisco | [East](before-1-east.jpg) | [East](after-1-east.jpg) |
| Passage | [Uphill](before-1-passage.jpg) | [Uphill](after-1-passage.jpg) |
| Passage | [Downhill](before-1-down.jpg) | [Downhill](after-1-down.jpg) |
| Rain | [Night](before-4-passage.jpg) | [Night](after-4-passage.jpg) |
| Zela | [Front](before-1-zela.jpg) | [Front](after-1-zela.jpg) |
| Park | [Side](before-1-park.jpg) | [Side](after-1-park.jpg) |

[Capture script](views.mjs) · [Before](before.json) · [After](after.json) · [WebGL 2](gl.json). Run `node tasks/evidence/ENV_40/views.mjs check . gpu` from this checkout with a fresh tag, or use gl for fallback. Headless Chrome, low quality, seed 33, 960 × 540, 56° vertical field, reduced motion, Tarde and rainy Noche. Camera positions and targets are fixed in world space for comparison. The production entry grew from 1,088,770 to 1,093,260 bytes, +2,022 bytes under Node gzipSync. No new external assets. No physical phone or laptop benchmark.

## Integration

- The runtime district grades are 0.30%, 0.35% and 0.40% uphill toward Zela. Crossing road elevations are 0.165, 0.594 and 1.089 m. The layout factory still supports a flat control profile. The provisional gate sightline to the raised cross clears the roof estimate by 0.31 m. Recheck with the final frontages.
- ENV_37 should sample districtFloor, including the ramp just west of precinct.divide. Garden level is 1.09325 m and church level 1.69325 m. Keep the lower park link and upper ramp clear. Preserve the shared paving in terraces.ts.
- ENV_38 should adapt ENV_34 frontage foundations, glazing and collision heights to layout.section(z).street, retaining level doors. Avoid adding height twice to ENV_35 plantings or the ENV_36 church. Remove the study rails when adding church solids. Check the approach in all light states.
- The standalone progression module records the raised Part 3 and 4 spawns. [Updated fixture](fixtures.json) preserves the original CORE_04 fixture separately. World-space tests compare the player and shoe sampler against downward rays, exercise the gate and garden in both directions and verify the smooth passage bypass.

## Review notes

The WebGPU median interval stayed at 16.7 ms, with the 95th percentile at 16.7–16.8 ms. Median draws rose from 110 to 111 at the Cathedral, 29 to 30 at Zela and 24 to 25 in the park. The passage stayed at 97 in daylight and 177 in rain. The flights are easier to distinguish looking uphill. From above, the matching slab finish gives the tread edges less contrast. The western Cathedral side exposes more steps while the east landing meets the higher gate. [WebGL passage](gl-1-passage.jpg) · [WebGL Zela](gl-1-zela.jpg).

The grade is local to the photographed approaches. The main square, fountain and arcades retain their previous levels. The rain system follows the broad street grade. Reflections remain an approximation on individual treads.
