# QA_31 character and motion adoption

2026-12-22 • Iris • measured at `0b42a6b`, which includes GEN_50. SZ_19 reached main later and is not in these figures

**Recommendation: PASS on laptop for greeting, normal walking and sitting.** They pass in headless Chrome and on a physical laptop, and GEN_50 fixed the memory defect found by the first pass of this review. **On phones, accepted by the owner without measurements.**

**Decision, 2026-12-22: the owner accepted these recommendations.**

**This review is not independent.** Iris, an AI agent, built most of the work under review. A second reviewer should repeat at least the commands below.

## Per feature

| Feature | Low, headless | High, headless | Laptop | Phone | Recommendation |
|---|---|---|---|---|---|
| Anny bodies (GEN_38) | Not a candidate | Not a candidate | — | — | **Reject.** Keep the shipped body, as GEN_38 advised |
| Greeting with the wave clip | Pass | Pass | Pass | Not measured, accepted by the owner | Pass on laptop |
| Walking with foot contact, on level ground, slopes and side steps | Pass | Pass | Pass | Not measured, accepted by the owner | Pass on laptop |
| Walking on steep flights | Fail | Fail | — | — | **Reject** for this clip. Use the crowd's walk |
| Sitting and rising (GEN_44) | Pass | Pass | Pass | Not measured, accepted by the owner | Pass on laptop |
| Bow and turn clips | Not replayed here | Not replayed here | — | — | Hold. Only GEN_42's tests cover them |
| Foot contact for the whole crowd | Not measured | Not measured | — | — | **Reject.** 31 residents cost 2.5 ms a frame of CPU. Use it for a few near the camera |
| GEN_45, GEN_46, GEN_47 | Absent | Absent | — | — | Unapproved. Each needs its own review. GNM faces also need QA_30 |

The laptop column covers both tiers on both renderers, one start each.

## Phone

No phone figures exist. The test page was served to the owner's iPhone twice and no report arrived. On 2026-12-22 the owner said that it works, that mobile needs much more optimisation, and that it is acceptable for now. That is an observation. It is not known whether the test page itself finished. The 30 fps phone target stays unproven until the mobile work happens.

## What remains

Before any of this runs in the game, under cards of its own:

1. **Give the crowd and residents one seat ledger.** The crowd keeps its own record of seven benches and knows nothing about GEN_44 reservations. The demonstration's bench is not one of the seven, so no clash was seen.
2. **Make the resident an obstacle.** In the demonstration, the player and the crowd do not know it is there.
3. **Take ownership of navigation.** The demonstration's host is not a game system.

## Memory growth, fixed by GEN_50

In Three.js r180 a drawn object listens for its material's disposal, and disposing the geometry alone does not remove that listener. The resident borrowed the crowd's materials, which are never disposed, so every removed resident stayed reachable. GEN_50 gives each resident its own copies, which share the textures and are disposed with it.

Ten mounts and teardowns, after forced garbage collection:

| MB per cycle | WebGPU | WebGL 2 | Listeners left per cycle |
|---|---|---|---|
| City alone, same time | 0.47 | 0.21 | 0 |
| Resident as built before GEN_50 | 2.11 | 1.60 | 1 |
| Resident now | 0.67 | 0.40 | 0 |

The three kinds ran side by side in separate browsers. The remaining 0.2 MB over the city is not residents kept in memory: heap snapshots over 20 cycles on WebGPU, in [GEN_50](../GEN_50/README.md), found none of their meshes or geometry.

**The city alone also grows**, with no resident. CORE_24 fixes that. The figures above were taken before it.

## Cost

Each start measures the city alone, a first run, a repeat, and the city again, with the same camera and random seed. Times are gaps between frames the game drew. The game draws at most 60 frames a second.

### Headless

Three fresh browser starts per renderer and tier, headless Chrome on an Apple M4 Max, 960 × 600.

| | WebGPU Low | WebGL 2 Low | WebGPU High | WebGL 2 High |
|---|---|---|---|---|
| p95 frame, city alone, ms | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 |
| p95 frame, with the resident, ms | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 |
| Worst frame, ms | 16.8 | 16.8 | 16.8 | 16.8 |
| Longest motion step, ms of CPU | 9.4 | 9.3 | 9.5 | 9.9 |

### Physical laptop

MacBook Pro M4 Max on mains power, visible Chrome, 120 Hz screen, 1440 × 813 at 2×. **One start per renderer and tier.** The median was 16.7 ms throughout, with no gap over 100 ms and no error.

| p95 / worst, ms | City before | First run | Repeat | City after |
|---|---|---|---|---|
| WebGPU Low | 16.8 / 25.3 | 17.1 / 25.4 | 17.0 / 25.4 | 16.9 / 25.4 |
| WebGPU High | 16.8 / 24.3 | 16.9 / 25.4 | 16.8 / 25.6 | 16.9 / 25.6 |
| WebGL 2 Low | 16.9 / 25.2 | 16.8 / 25.4 | 17.0 / 25.3 | 17.3 / 25.4 |
| WebGL 2 High | 16.7 / 25.1 | 17.1 / 26.6 | 18.0 / 18.6 | 18.0 / 18.4 |

- Every p95 is inside the 10% limit. The largest rise, 8% on WebGL 2 High, was still there in the city alone afterwards.
- The 25 ms frames also occur in the city alone. Each is one missed refresh of a 120 Hz screen.
- An earlier laptop run timed the browser's 120 Hz callbacks instead of drawn frames. It was discarded and repeated.

### Reading these

- The motion takes 0.1 to 0.2 ms of CPU in a typical frame, and up to 10 ms in the longest step of a run.
- With a cap of 60 a second, these show no late frame but not how much headroom is left. This is a fast laptop, so they say nothing about a slower one.
- **Transfer.** 19.8 MB on Low and 23.9 MB on High before the resident, then 43 KB more, all gzip sizes computed from the files. The first figure is everything the page had loaded when the city was ready. An ordinary visit requests none of the 43 KB.

## Replay

`offline.mjs` steps each sequence at 60 Hz and applies GEN_44's limits.

- **Shared route**, 75 seconds: all three bodies stay within every sitting limit, with one reservation and one release.
- **Second sequence**, 42 seconds: another style, order, place and seat, and two sittings. It is only data in `sequences.json`. All three bodies pass.
- **Cancelling** in each of eight phases leaves the resident free, on the ground, with the seat released. Tearing down in each phase frees the seat too.
- **Refusals.** A blocked seat gives a reason. A held seat refuses a second resident, and is released once.
- **Reproduction.** This replay gave the same file before and after GEN_50. In the first pass, GEN_43 and GEN_44's studies gave the same figures again, apart from CPU timings. They were not rerun.
- **Steep flight.** On the shared route's front steps a shoe sinks 65 mm on the short body and 49 mm on the tall one.
- Shoes start up to 17 mm into the slope when a resident is placed there. This settles below 10 mm within six frames.

Gait against the crowd is in [GEN_43](../GEN_43/README.md), and sitting against the crowd in [GEN_44](../GEN_44/README.md). The crowd's feet still slip less on most walks. Its pelvis jumps far more at steps, and its way of sitting slides the feet 0.46 m.

## In the browser

On WebGPU and WebGL 2:

- **Missing library or clip file.** The resident stays where it is, uses its own wave, and reserves no seat. The only console message is the failed request.
- **Player.** Two seconds of walking covers 4.3 to 4.4 m alone and the same, within 0.1 m, with the resident mounted. Touch input was not tested.
- **Rollback.** Nothing in the game loads this work, so today's rollback is to leave it off. After removal, frame times and object counts return to the control's.

## Rights

- The shipped build holds no clip, clip library, model or offline tool.
- The review build adds five clips. Three were made for this project. The walk and the sit were generated offline with NVIDIA Kimodo and are recorded as redistributable. The owner accepted those terms in GEN_48.
- `library.json` no longer names a tool or model. GEN_50 moved each clip's provenance to a file that stays in the repository, as the owner asked.
- No Anny or SMPL file is present. This is a reading of the records, not legal advice.
- If optional motion fails, the fallback is the resident's own standing, turning and wave in `src/residents/pilot.ts`.

## Commands

```
node tasks/evidence/QA_31/offline.mjs OUT.json
node tasks/evidence/QA_31/build.mjs DIST
node tasks/evidence/QA_31/live.mjs DIST OUT measure gpu low 3     # also gl, high, --headed
node tasks/evidence/QA_31/live.mjs DIST OUT cycles gpu
node tasks/evidence/QA_31/live.mjs DIST OUT checks gpu
```

The full suite was not rerun here. It passed on GEN_50's merge, `ec3a216`, and this card changes no game file.

The review build switches development hooks on, so its transfer total is slightly above the shipped game's.

`seated.jpg` is the measured view on High. The owner approved GEN_44's views on 2026-12-21. The GEN_42 and GEN_43 views still have no explicit critique.

## Next consumer

GEN_51, the integration work above.
