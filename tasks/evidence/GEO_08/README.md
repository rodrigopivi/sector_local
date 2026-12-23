# GEO_08 • Playable northern pilot

22 December 2026 · base 297007e · [GEO_06 parcels](../GEO_06/README.md) · [GEO_07 study](../GEO_07/README.md) · [lot table](../../../src/northPilot/lots.json)

**Both sectors pass the technical checks. Adoption is on hold** until Rodrigo has judged the picture and a real phone has walked the route. The default city is unchanged.

## Try it

`npm run dev`, then open `/?play&north=study`. The game starts on Moral in front of two generated houses. **N** switches between the generated houses and today's houses in place. `north=control` starts with today's houses. The switch is ignored in the campaign and in the older `pilot` mode.

## What changed from GEO_07

- **No forecourts.** GEO_07 set its houses back 2.7 or 4.8 m. Every street in the pilot already has houses on both sides at the sidewalk, and the [street photographs](../../../references/santa-catalina/README.md) show the same closed wall. The generated houses therefore stand on the existing wall line. Ramps, landings and steps are gone. The door sill is 6 cm above the sidewalk in front of the door, on a level floor, with a foundation down to the low end.
- **Eleven of fourteen lots.** The lot on San Francisco and the two beside its corner with Zela stay out. The houses there follow the street photographs (ENV_34), and a missing outline in OpenStreetMap is weaker evidence than a photograph.
- **Lots end at party walls.** A lot that ended less than one bay (3.2 m) from an existing party wall now ends at that wall. Each lot then lies inside one existing house, so bends in the wall and collision agree. Widths differ from the proposals by −1.6 to +5.5 m. Seven existing houses are replaced whole. Four are cut and keep their look on the remaining 3.5 to 9.7 m.
- **Fewer doors.** Slightly narrower bays and a rule that a shop with three bays shows a shop window. Storey heights vary between 4.1 and 4.9 m.
- **Same streets.** GEO_05 is within 4 mm of today's street surface, so the pilot keeps the game's own sidewalks, grades and paving. Nothing here tests a new street mesh.

The houses use the shared facade writer, materials, shop displays and signs, and the seeded streams of GEN_04. There are no new assets. Lot shapes derive from © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

## Pictures

Left today, right the pilot. WebGPU, 1280 × 720, same camera, light and session, residents hidden.

![Six matched pairs in the morning](day.jpg)
![Rain and night on WebGPU, morning on WebGL 2](rain-night-webgl.jpg)

Critique

- The street wall stays closed and the new houses belong to the same town. Moral gains colour and a timber gallery like the one in `moral.jpg`.
- Six of the eleven are single-storey shops with this seed. Ugarte north and Zela lose a two-storey house each and look flatter than today.
- There are still more doors than in the photographs, because the facade writer adds a second door to every house with two or more bays.
- Street lamps were placed for the old windows. On Moral one now hangs in front of a door's fanlight.
- Nothing here is closer to a particular real house. The lots are inferred, so this is variety, not added accuracy.

## Checks

| Check | Result |
|---|---|
| Default game | Index and vertex data of both street builders byte-identical to main (`usual.mjs`). It does not download the pilot code |
| Control mode | Same triangles as the default game |
| Rollback with N | Eight views each on WebGPU, WebGL 2 and WebGPU at night. Every final comparison returned to the control with at most 0.01 % of pixels changed |
| On foot, sprinting | Both directions round Moral, Santa Catalina, Ugarte, San Francisco and Zela, 507 to 643 m. One direction repeated on WebGL 2 |
| By bicycle | Both directions, 495 and 549 m, WebGPU |
| Collision and camera | No frame with the walker or the camera inside a wall. The bicycle's body was not tested against walls. Collision data is unchanged |
| Grounding | Every generated door 2 to 20 cm above its sidewalk, no floating end, wall on the collision line (`tests/geo_08.test.mjs`) |
| Isolation | Campaign and older pilot mode ignore the switch. No storage key written by loading either version |

One early bicycle run stopped at a planter on San Francisco in both versions. The script's line was wrong and was moved.

Residents, traffic, anchors and saves read the same data as before. I saw residents on Moral in the pictures but did not measure their feet. Drainage was not simulated. Street grades and paving are unchanged and all sills are above the sidewalk.

Full suite: 960 of 968 passed, 7 skipped, 1 failed. The failure was a CPU time limit in the WebGL 2 bicycle test while six test files ran at once. That file then passed three times out of three alone. The start position moved afterwards; the walking route was repeated with it.

## Cost

Apple laptop, headless Chrome. Time until the graphics work of one frame is finished, today against the pilot in one session. Noise is today against itself.

| Setting | Today p50 ms | Pilot p50 | Noise p50 | Pilot p95 | Noise p95 |
|---|---:|---:|---:|---:|---:|
| Desktop WebGPU, three places | 4.9 to 8.0 | −1.3 to +4.1 % | 0 % | −1.6 to +2.7 % | 0 to +1.8 % |
| Desktop WebGL 2 | 7.2 to 8.8 | −1.1 to +2.1 % | −8.7 to +4.7 % | −12.7 to +1.3 % | −19.1 to 0 % |
| Phone settings, WebGPU | 5.6 to 8.2 | −1.6 to +1.2 % | −4.8 to +1.8 % | +4.7 to +9.1 % | −1.5 to +5.4 % |
| Phone settings, WebGL 2 | 7.0 to 8.5 | −1.2 to +10.6 % | −4.9 to 0 % | −2.5 to +8.7 % | −18.3 to 0 % |

Moral on phone settings with WebGL 2 is the clearest increase. A repeat gave +5.5 % at p50 and +9.4 % at p95, about 0.5 and 1.3 ms. The pilot adds at most one draw and about 38,000 triangles to a view, shadows included.

Walking the loop on phone settings with the processor slowed four times: median 33.3 ms for both, p95 36.7 today and 37.0 pilot, frames over 100 ms 4 today and 5 pilot, worst 112 and 115 ms. No new freeze on entering a street.

The opt-in page builds both versions at start, so it holds more geometry than either alone. An adopted version would hold one.

## Decision by sector

| Sector | Lots | Technical | Adoption |
|---|---:|---|---|
| Moral–Ugarte | 6 | Pass | Hold for the visual review and a phone |
| Ugarte–Zela | 5 | Pass | Hold. I expect a request for more two-storey houses |

No spatial or performance budget had been agreed in numbers. I used collision equality for space, and the 60 fps laptop and 30 fps phone targets of the brief plus "no new frame over 250 ms" for speed.

Not done: any physical device, heat, memory on a phone, a survey of the real houses.

GEO_09 stays blocked until Rodrigo approves the pilot.

## Reproduce

```sh
node tools/geo/pilot/lots.mjs                 # rebuild the lot table
node --test tests/geo_08.test.mjs
node tools/geo/pilot/usual.mjs [OTHER_CHECKOUT]
node tasks/evidence/CORE_25/phone.mjs build qa-output/GEO_08/pilot
node tools/geo/pilot/views.mjs qa-output/GEO_08/pilot qa-output/GEO_08/views [webgl] [night]
node tools/geo/pilot/route.mjs qa-output/GEO_08/pilot foot|bike out|back study|control [gl] [phone]
node tools/geo/pilot/cost.mjs qa-output/GEO_08/pilot phone|desktop    # alone
node tools/geo/pilot/live.mjs qa-output/GEO_08/pilot qa-output/GEO_08/live
```
