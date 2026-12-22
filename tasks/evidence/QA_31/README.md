# QA_31 character and motion adoption

2026-12-21 • Iris • revision `fb5010c`, no game source changed

**Recommendation: HOLD. Nothing here should ship yet.** The motion itself passes in headless runs. One memory defect has to be fixed first, and no physical laptop or phone has been measured. The final decision is the owner's.

**This review is not independent.** Iris, an AI agent, built most of the work under review. A second reviewer should repeat at least the commands below.

## Per feature

| Feature | Low, headless | High, headless | Laptop | Phone | Recommendation |
|---|---|---|---|---|---|
| Anny bodies (GEN_38) | Not a candidate | Not a candidate | — | — | **Reject.** Keep the shipped body, as GEN_38 advised |
| Greeting with the wave clip | Pass | Pass | Not measured | Not measured | Hold |
| Walking with foot contact, on level ground, slopes and side steps | Pass | Pass | Not measured | Not measured | Hold |
| Walking on steep flights | Fail | Fail | — | — | **Reject** for this clip. Use the crowd's walk |
| Sitting and rising (GEN_44) | Pass | Pass | Not measured | Not measured | Hold |
| Bow and turn clips | Not replayed here | Not replayed here | — | — | Hold. Only GEN_42's tests cover them |
| Foot contact for the whole crowd | Not measured | Not measured | — | — | **Reject.** 31 residents cost 2.5 ms a frame of CPU. Use it for a few near the camera |
| GEN_45, GEN_46, GEN_47 | Absent | Absent | — | — | Unapproved. Each needs its own review. GNM faces also need QA_30 |

## What has to happen before a pass

1. **Fix the memory growth below.** It is a small change to `src/residents/pilot.ts`, which needs its own card.
2. **Measure a physical laptop and a phone.** `review.js` does this by itself from one page.
3. **Give the crowd and residents one seat ledger.** The crowd keeps its own record of seven benches and knows nothing about GEN_44 reservations. The demonstration's bench is not one of the seven, so no clash was seen.
4. **Make the resident an obstacle.** In the demonstration, the player and the crowd do not know it is there.
5. **Take ownership of navigation.** The demonstration's host is not a game system.

## Memory growth

Each time a resident is mounted and removed, memory grows and is not returned. Ten cycles, after forced garbage collection:

| MB per cycle | WebGPU | WebGL 2 | Listeners left per cycle |
|---|---|---|---|
| City alone, same time | 0.42 | 0.20 | 0 |
| Resident with the crowd's materials, as built | 2.11 | 1.60 | 1 |
| Resident with its own copies of the materials | 0.67 | 0.39 | 0 |

**Cause.** In Three.js r180 a drawn object listens for its material's disposal. Disposing the geometry alone does not remove that listener. The resident borrows the crowd's materials, which are never disposed, so every removed resident stays reachable.

**Fix tried here.** The resident clones the two materials, shares their textures, and disposes the clones when it goes. That caused no late frame on either renderer in one start each. The renderer's own geometry and texture counts never moved, so they do not reveal this defect.

The shipped pilot uses the same resident code. It mounts one resident per visit, so its effect there should be a single copy. That was not measured.

## Cost

Three fresh browser starts per renderer and tier, headless Chrome on an Apple M4 Max, 960 × 600. Each start measures the city alone, a first run, a repeat, and the city again, with the same camera and random seed.

| | WebGPU Low | WebGL 2 Low | WebGPU High | WebGL 2 High |
|---|---|---|---|---|
| p95 frame, city alone, ms | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 |
| p95 frame, first run, ms | 16.7–16.8 | 16.7–16.8 | 16.7–16.8 | 16.7 |
| Worst frame, first run, ms | 16.8 | 16.8 | 16.8 | 16.8 |
| Longest motion step, ms of CPU | 8.5 | 7.4 | 8.8 | 10 |

- The motion takes 0.1 to 0.2 ms of CPU in a typical frame. The longest step falls once per run.
- These frames are capped at 60 per second, so they show no late frame but not how much headroom is left. They say nothing about a slower machine.
- **Transfer.** 19.8 MB on Low and 23.9 MB on High before the resident, then 44 KB more, all gzip sizes computed from the files. The first figure is everything the page had loaded when the city was ready. An ordinary visit requests none of the 44 KB.

## Replay

`offline.mjs` steps each sequence at 60 Hz and applies GEN_44's limits.

- **Shared route**, 75 seconds: all three bodies stay within every sitting limit, with one reservation and one release.
- **Second sequence**, 42 seconds: another style, order, place and seat, and two sittings. It is only data in `sequences.json`. All three bodies pass.
- **Cancelling** in each of eight phases leaves the resident free, on the ground, with the seat released. Tearing down in each phase frees the seat too.
- **Refusals.** A blocked seat gives a reason. A held seat refuses a second resident, and is released once.
- **Reproduction.** GEN_43 and GEN_44's studies give the same figures again, apart from CPU timings.
- **Steep flight.** On the shared route's front steps a shoe sinks 65 mm on the short body and 49 mm on the tall one.
- Shoes start up to 17 mm into the slope when a resident is placed there. This settles below 10 mm within six frames.

Gait against the crowd is in [GEN_43](../GEN_43/README.md), and sitting against the crowd in [GEN_44](../GEN_44/README.md). The crowd's feet still slip less on most walks. Its pelvis jumps far more at steps, and its way of sitting slides the feet 0.46 m.

## In the browser

On WebGPU and WebGL 2:

- **Missing library or clip file.** The resident stays where it is, uses its own wave, and reserves no seat. The only console message is the failed request.
- **Player.** Two seconds of walking covers 4.3 m alone and 4.3 to 4.4 m with the resident mounted. Touch input was not tested.
- **Rollback.** Nothing in the game loads this work, so today's rollback is to leave it off. After removal, frame times and object counts return to the control's.

## Rights

- The shipped build holds no clip, clip library, model or offline tool.
- The review build adds five clips. Three were made for this project. The walk and the sit were generated offline with NVIDIA Kimodo and are marked redistributable in the library. The owner accepted those terms in GEN_48.
- `library.json` carries each clip's provenance, so shipping it as it is would put the Kimodo credit in a downloaded file. The owner chose repository credit only. Strip it at integration, or confirm it may stay.
- No Anny or SMPL file is present. This is a reading of the records, not legal advice.
- If optional motion fails, the fallback is the resident's own standing, turning and wave in `src/residents/pilot.ts`.

## Commands

```
node tasks/evidence/QA_31/offline.mjs OUT.json
node tasks/evidence/QA_31/build.mjs DIST
node tasks/evidence/QA_31/live.mjs DIST OUT measure gpu low 3     # also gl, high, --own, --headed
node tasks/evidence/QA_31/live.mjs DIST OUT cycles gpu
node tasks/evidence/QA_31/live.mjs DIST OUT checks gpu
```

`tests/gen_39` to `gen_44`: 59 pass. The full suite was not rerun, because no game file changed. It passed on the GEN_44 merge just before this revision.

The review build switches development hooks on, so its transfer total is slightly above the shipped game's.

`seated.jpg` is the measured view on High. The owner approved GEN_44's views on 2026-12-21. The GEN_42 and GEN_43 views still have no explicit critique.

## Next consumer

A card for the memory fix, then the laptop and phone runs, then the owner's decision.
