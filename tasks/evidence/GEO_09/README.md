# GEO_09 • Streets give back graphics memory when nobody sees them

22 December 2026 · branch codex/geo_09-iris · on request only, with `?play&sectors` or `?play&sectors=40` for a budget in MB

## In short

- **It works on both renderers and changes nothing by default.** The ordinary game never loads this code.
- **It helps memory, not speed.** After a lap of every street, they hold about 43 MB instead of 63. Frame times are the same with it on and off.
- **It does not lower the peak yet.** A first lap still reaches 62 to 64 MB, because parts are kept for 8 seconds after they were last drawn and several streets are in view at once.
- **Its value is growth.** All streets together are smaller than the residents (112 MB) or the Cathedral (99 MB). With it, new streets need not add to what a phone holds at rest.
- **No physical phone was used.** Keep it on request until one has been tried.

## How it works

| | |
|---|---|
| Sectors | `mercaderes`, `san-francisco`, `santa-catalina`, `moral-ugarte-zela`, in 55 parts |
| Release | Over budget only. Farthest first, not drawn for 8 s, more than 45 m away |
| Return | Parts within 30 m of the next 4 s of travel, up to about 1 MB a frame. Anything drawn earlier uploads at once |
| Always kept | Collision, floors, routes and the geometry in ordinary memory |
| Left alone | Instanced geometry, and anything shared with the rest of the city |
| If something fails | Streaming stops, the page notes it and the city is drawn as usual |

There are no downloads to stream. The streets are built in code, so "failed loads" here means a failed module or a failed release. Sectors share no borders to stitch: neighbouring geometry and collision are never cut.

## Two traps in Three r180

- **Disposing geometry is not enough.** Three skips the upload of a still object, so a disposed one is drawn with missing buffers. A released part returns under a new geometry that shares the same arrays.
- **WebGL 2 kept everything.** A deleted buffer lives on while a vertex array refers to it, and Three never deletes those. My first version reported savings that were not real. The buffers were then tracked at the WebGL calls themselves:

| All buffers of the city, WebGL 2 | Streets loaded | Released | Back |
|---|---:|---:|---:|
| First version | 261 MB | 261 MB | 329 MB |
| Now | 246 MB | 188 MB | 248 MB |

## Rides

1.2 km at 14 m/s, faster than the bicycle, past every street. Phone settings with the processor slowed four times, on a laptop, one run at a time. Budget 40 MB.

| | Lap | Median | 95 % | Worst | Over 50 ms | Streets at the end |
|---|---|---:|---:|---:|---:|---:|
| WebGPU, off | first | 33.3 | 37.0 | 140 | 59 | |
| WebGPU, on | first | 33.3 | 37.1 | 142 | 59 | |
| WebGPU, off | second | 33.3 | 36.5 | 54 | 1 | 64 MB |
| WebGPU, on | second | 33.3 | 36.3 | 54 | 1 | 44 MB |
| WebGL 2, off | first | 33.3 | 37.7 | 154 | 69 | |
| WebGL 2, on | first | 33.3 | 37.8 | 152 | 70 | |
| WebGL 2, off | second | 33.3 | 36.7 | 66 | 9 | 62 MB |
| WebGL 2, on | second | 33.3 | 36.9 | 70 | 11 | 43 MB |

Frame times in ms. The WebGL 2 rows were taken before vertex arrays were deleted as well. The final build has not been timed again on its own, because other work was using the computer. No network request was made during any ride.

## Other checks

- **Same picture.** Seven views before and after everything was released differ by 0 to 0.9 % of the pixels. Two ordinary visits without a release differ by 0 to 1.2 %. Day on both renderers, rain on WebGPU, night on WebGL 2.
- **Rain, jumps and fast reversals.** Three laps with a 20 MB budget settle at 18 to 22 MB each time, with 124 releases, no graphics error and no frame over 23 ms in the reversals (laptop).
- **Failures.** With the module blocked, or a release that breaks half way, all seven views stay whole on WebGPU. The broken release was also tried on WebGL 2.
- **Collision.** 629 blocks before and after, in every run.
- **Tests.** 973 of 980 pass, 7 are skipped and none fail.

## Found on the way

One WebGL 2 error in the first frame of the plaza greeter. It also happens with streaming off, so it has its own card, [CORE_30](../../todo/CORE_30_FIX_THE_GREETERS_FIRST_WEBGL_DRAW.md).

## Limits and next step

- It relies on Three's internals (`_attributes`, `vaoCache`). If they are missing, streaming refuses to start. Check again when Three is updated.
- Recovery after the device takes the graphics away was not tested. The game's existing message covers it.
- **Budget for GEO_10:** 40 MB of streets at rest on phones. The peak needs finer parts or fewer streets in view at once. The larger saving is in residents and the Cathedral.

## Reproduce

```sh
node tasks/evidence/CORE_25/phone.mjs build DIST
node tools/geo/stream/ride.mjs DIST ride 40 phone gl     # alone, about 3.5 minutes
node tools/geo/stream/ride.mjs DIST stress 20 gl
node tools/geo/stream/same.mjs DIST OUT webgl night
node tools/geo/stream/same.mjs DIST OUT broken
```
