# ENG_01 • Where the time goes

24 December 2026. Measured the game code of `fedbd6ae`. No game code was changed.

**In short**

- The game takes 6.3 s to first control on this laptop (WebGPU) and 7.0 s on WebGL 2. Building the city takes 64 % of that, writing shader text about 26 %.
- 60 fps held in nearly every frame. A frame costs 7 to 10 ms of the main thread. Half to 70 % of it is people, and 40 % of that is one linear search for the nearest obstacle.
- The pause at the first step is the arrival of the residents: two large pictures handed to the graphics chip in one frame, plus shader text. WebGL 2 also waits for shader programs when the driver does not know them.
- The long frames of WebGL 2 on the lap are not a change between versions. They depend on whether the driver already knows the shaders.
- A better search and earlier preparation come before workers. Nothing here asks for WASM.

## Method and limits

| | |
|---|---|
| Machine | Laptop, Apple M4 Max, 48 GB, macOS 15.6.1, on its charger, no heat warning. **Correction, 24 December:** `start-webgpu-dev.json` and `step-pictures-webgl.json` were recorded on battery, at 100 %. Do not compare them closely with the others |
| Browser | Chrome 159.0.8154.113, **headless**, 1440 × 900 at 2 pixels per point |
| Build | Production build with source maps, served from the same machine. One run of the development server |
| Quality | High, unless a table says otherwise |
| Conditions | One heavy command at a time, nobody playing, waits until other programs are calm. `disturbed` in the JSON files counts samples kept in spite of other work: none. The first WebGPU start-up series and the lap are older than this counter; their runs were repeated when disturbed |

- **A laptop is not a phone.** No phone was measured. Every phone number is missing on purpose.
- The network costs nothing here. A real visit adds the download.
- The driver keeps translated shaders between browsers. All start-up and first-step numbers have this store **warm**. A first visit is slower.
- The profiler adds a little time. Totals come from runs without it, shares from runs with it.
- With five to ten starts, p95 and p99 are the worst start.
- "Work" is the time of the main thread in one frame. It is what a limit of 60 fps hides.
- Time of the graphics chip comes from WebGPU time stamps (`?measure`). Passes overlap on Apple chips, so only the whole frame is given, not a sum of passes. The chip lowers its clock when it has little to do, so readings of the same scene differ by 1 to 3 ms. The probe reads only WebGPU's stamps, so WebGL 2 has no chip times.

## Start-up

Milliseconds. WebGPU: 7 starts. WebGL 2: 5 starts.

| | WebGPU median | worst | WebGL 2 median | worst |
|---|---|---|---|---|
| Load: page, code, city data, graphics device | 180 | 184 | 186 | 193 |
| Build: stone, skyline, gardens | 126 | 135 | 120 | 126 |
| Build: streets | 3031 | 3155 | 3065 | 3158 |
| Build: fountain | 125 | 126 | 125 | 128 |
| Build: fronts and lights (630 of it the Cathedral) | 721 | 726 | 730 | 757 |
| Materials and first draw | 2071 | 2081 | 2752 | 2856 |
| **First control** | **6260** | 6386 | **7022** | 7229 |
| Fine paving ready | 6813 | 6912 | 7719 | 7943 |
| Residents ready | 7457 | 7557 | 8592 | 8907 |
| Longest single task | 2582 | 2703 | 2664 | 2770 |

The development server: first control 7263 ms, residents 8254 ms in one start without the profiler (754 ms of it after the set-up, not explained), and 6638 and 7876 ms in one with it. The streets take 3.1 to 3.2 s there, too. The production build is the better thing to measure and no other cause appears in development.

What ran until the residents were ready, from the profiler (WebGPU 3 runs, 7.7 s busy; WebGL 2 2 runs, 8.9 s busy):

| Kind of work | WebGPU | | WebGL 2 | |
|---|---|---|---|---|
| Building the city | 3600 | 47 % | 3610 | 41 % |
| Writing shader text | 1977 | 26 % | 2198 | 25 % |
| Shader programs and pipelines | 55 | 1 % | 830 | 9 % |
| Pictures to the graphics chip | 138 | 2 % | 215 | 2 % |
| Rest of drawing | 370 | 5 % | 420 | 5 % |
| People: moving | 365 | 5 % | 400 | 5 % |
| People: bodies and clothes | 249 | 3 % | 260 | 3 % |
| Water and rain | 235 | 3 % | 240 | 3 % |
| Garbage collection | 128 | 2 % | about 130 | 1 % |
| Sound | 86 | 1 % | 84 | 1 % |

Files with the most time in the streets stage, WebGPU, with everything they call. They overlap, so do not add them: `chili/layout.ts` 856 (its `near` 515 by itself), `paving/cells.ts` 836, `bolivar/build.ts` 670, `chili/build.ts` 592, `chili/park.ts` 548, `bolivar/net.ts` 335 (`on` 256 by itself), `jerusalen/street.ts` 250, `marina/build.ts` 238, `interiors/craft.ts` 208.

**Worker of the texture decoder:** two workers, five requests, only after first control. Each lived about 130 ms on WebGPU (117 and 130 ms busy) and 227 ms on WebGL 2 (227 and 198). They do not delay the start. The game has no other worker.

## Frames

Milliseconds, 8 s per scene (about 480 frames). "Chip" is the graphics chip, 205 to 291 frames.

| WebGPU | Work median | p95 | p99 | Worst | Chip median | p95 | p99 | Worst | Frames over 20 ms |
|---|---|---|---|---|---|---|---|---|---|
| Standing, plaza | 7.6 | 9.2 | 9.9 | 11.3 | 4.4 | 6.1 | 10.2 | 10.9 | 0 |
| Walking, plaza | 9.9 | 10.8 | 14.0 | 14.9 | 5.9 | 10.8 | 11.4 | 12.4 | 0 |
| Standing, Jerusalén | 7.3 | 8.2 | 8.7 | 12.8 | 3.7 | 7.9 | 10.7 | 13.4 | 0 |
| Walking, Jerusalén | 8.2 | 8.9 | 13.0 | 15.2 | 6.4 | 9.5 | 12.7 | 13.8 | 0 |
| Riding, plaza | 10.0 | 10.5 | 11.2 | 25.0 | 6.6 | 8.5 | 10.0 | 11.5 | 0 |

| WebGL 2 | Work median | p95 | p99 | Worst | Frames over 20 ms |
|---|---|---|---|---|---|
| Standing, plaza | 7.3 | 9.0 | 12.2 | 14.2 | 0 |
| Walking, plaza | 9.7 | 10.6 | 13.9 | 14.4 | 0 |
| Standing, Jerusalén | 7.3 | 8.3 | 9.1 | 12.6 | 0 |
| Walking, Jerusalén | 7.8 | 8.8 | 12.8 | 14.3 | 0 |
| Riding, plaza | 9.8 | 11.0 | 18.1 | 39.5 | 1 (33 ms) |

The clock itself: median 16.7 and p99 16.8 ms in every scene.

Average work per frame by subsystem, from the profiler, WebGPU. WebGL 2 is within 0.5 ms.

| | Standing, plaza | Walking, plaza | Walking, Jerusalén | Riding, plaza |
|---|---|---|---|---|
| People | 5.40 | 5.35 | 5.48 | 5.32 |
| Drawing, shadows included | 2.01 | 4.22 | 2.36 | 3.78 |
| of it shadows | 0.32 | 2.08 | 0.92 | 1.97 |
| Player and collision | 0.09 | 0.14 | 0.10 | 0.68 |
| Water and rain | 0.21 | 0.21 | 0.21 | 0.21 |
| Garbage collection | 0.10 | 0.10 | 0.09 | 0.10 |
| Pigeons, traffic, sound, street memory | 0.05 | 0.07 | 0.05 | 0.06 |
| Draws in one frame | 134 | 522 | 262 | 437 |
| Triangles in one frame, millions | 2.1 | 8.6 | 4.5 | 7.0 |

- Draws and triangles are one sampled frame. In `frames-webgpu.json` the sample for the standing plaza fell on a frame that drew the shadows again (499 draws). The 134 come from an earlier run, and WebGL 2 gave 137.
- `src/pedestrians.ts` takes 5.2 ms of every frame, whatever is in view. Its `walk` has 3.4 ms with everything it calls, and `clearance` inside it 2.1 to 2.2.
- `clearance` compares a person with all 1743 obstacles: 9.0 µs per question. The same question with a 4 m grid takes 0.07 µs and gave the same answer 5420 times out of 5420 (`clearance.json`).
- 271 people are moved in every frame. From the starting place 29 are within 110 m, where people are shown.
- A moving view draws all three shadow layers again in every frame. That is why triangles go from 2.1 to 8.6 million.
- **Allocation** is 10 to 12 MB per frame, about 600 to 700 MB per second. People make 82 to 96 % of it, `clearance` alone 4.0 to 4.7 MB. It costs little here: about 20 small collections per second, the worst 0.4 ms, and one large one of 3.8 ms.

**What a frame costs without one kind of work** (WebGPU, one pass each, laptop). This is the upper limit of any improvement.

| Left out | Work, standing in the plaza | Work, riding | Chip, riding | Free fps, plaza | Free fps, riding |
|---|---|---|---|---|---|
| Nothing | 7.3 | 9.9 | 8.3 | 133 | 98 |
| Shadow layers drawn again | 7.4 | 8.3 | 4.3 | 134 | 116 |
| Moving the people | 3 | 5.6 | 9.3 | 276 | 183 |

Without the limit of 60 the time per frame equals the work of the main thread. **The main thread is the bottleneck here, not the graphics chip.**

## Memory

MB, one start each, then 1440 × 900 at 2.

| | WebGPU at start | after a walk | WebGL 2 at start | after a walk |
|---|---|---|---|---|
| Objects of the program | 57 | 71 | 57 | 67 |
| Arrays | 323 | 447 | 328 | 362 |
| Shapes in the scene (of them on the chip) | 257 (127) | 274 (208) | 253 (123) | 267 (202) |
| Buffers on the chip | 128 | 211 | 147 | 239 |
| Textures and picture buffers | 831 | 841 | 686 | 696 |
| of it smoothing | 415 | 415 | 249 | 249 |
| Graphics process, counted by the system | 2654 | 3178 | 2362 | 2647 |

The first six rows are counted from the calls of the game. The last one holds the driver, too.

## The pause at the first step (CORE_42)

Ten starts for each renderer, W pressed as soon as the player can walk, two seconds watched.

| | Longest frame, median | Worst | Starts with a frame over 200 ms |
|---|---|---|---|
| WebGPU, with the profiler | 168 ms | 171 ms | 0 of 10 |
| WebGL 2, with the profiler | 273 ms | 338 ms | 10 of 10 |
| WebGPU, without the profiler | 163 ms | 1653 ms | 2 of 10 (817 and 1653 ms, the first two starts) |

**The cause:** the residents arrive. Their code starts right after the player can walk, and everything they need is made on the main thread. The key press does not cause it. It falls into the same moment.

What runs in the longest frame, median of ten starts:

| | WebGPU, 168 ms | WebGL 2, 273 ms |
|---|---|---|
| **Handing over two pictures**: `faces.webp`, 3072 × 3072, and the clothes, 2048 × 2048 | 88 to 93 ms, 54 % | 153 to 167 ms, 57 % |
| Writing shader text | 42 to 44 ms, 26 % | 42 to 47 ms, 17 % |
| Building bodies and clothes | little | 32 to 36 ms, 12 % |
| Moving people | 10 to 12 ms, 6 % | |
| Function that waits | `_copyImageToTexture` | `texSubImage2D` |

Three more starts for each renderer recorded the pictures one by one: 52 to 55 and 33 to 34 ms on WebGPU, 96 to 97 and 55 to 65 ms on WebGL 2 (`step-pictures-*.json`). They are ordinary image elements, so their decoding probably happens inside this call.

**On WebGL 2 there is a second cause.** In 4 of the ten starts, all among the first four, further frames of 110 to 338 ms follow. The page waits there for shader programs (`getProgramParameter`, 31 to 277 ms). The later six starts had none: the driver knew the shaders by then. A first visit has them.

The first two WebGPU starts without the profiler show how large it can get. They came first in the series, had an average load of 5 on the machine before them, and had frames of 1653 and 817 ms; the next eight had 156 to 168 ms. What ran in them was not recorded. An empty store of translated shaders is the likely reason, not a proven one.

Not repeated: the comparison with the old Cathedral and the small window of `gen_34`. One early start with the settings of `gen_34` on WebGL 2 had a frame of 698 ms, 601 of it waiting for shader programs.

**What would fix it** (not tried): decode the two pictures away from the main thread (`createImageBitmap`), or store them compressed for the graphics chip like the other textures, and hand them over in different frames. Prepare the materials of a resident before that. On WebGL 2, do not ask for the state of a program until the driver is done.

## The WebGL 2 lap

The lap of CORE_39 with its phone settings (30 fps, low quality), on this laptop. First a full lap of each version: frames over 100 ms came at the same places in both, entering Mercaderes from the plaza and at two points further north. Then eight alternating pairs on that part of the lap.

| 8 pairs | `14abcfa`, before | `fedbd6ae`, now |
|---|---|---|
| Frames over 100 ms in each run | 3, 2, 0, 3, 0, 2, 0, 2 | 2, 0, 3, 0, 2, 0, 3, 0 |
| Pairs | | fewer in 5, more in 3 (p 0.73) |
| Worst frame | 344 ms | 345 ms |
| p99 | 40.1 to 41.6 ms | no difference (p 1) |

**It is not a change between versions.** The order was before, now, now, before. Every run right after the *other* build had 2 or 3 long frames. Every run right after the *same* build had none. The explanation that fits: the driver keeps translated shaders between browsers, and the other build pushes them out. The 7 against 2 of CORE_43 fits this. A first visit has the pauses.

**What runs in them:** the main thread is nearly idle, about 10 ms of work. The graphics process carries out one long batch of WebGL commands. A sample of that process names `newFunctionWithName:constantValues:` of Metal, 357 and 452 ms in runs with frames of 267 and 333 ms. The driver finishes shader programs when they are first drawn. 5 to 7 programs were linked and 2 to 6 first drawn just before each long frame.

## Cells of CORE_44

WebGPU, one pass per cell: 3 s standing in each of three places, 53 s riding from Puente Bolognesi to the plaza, 424 m at 8 m/s with a moved camera. "Free" is the rate without the limit of 60, laptop only.

**Standing, Bolognesi**

| Full parts to | Smoothed | fps | Worst frame | Work median | p95 | p99 | Worst | Chip median | p95 | p99 | Free fps |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 12 m | yes | 60 | 17 ms | 8.1 | 8.7 | 9.4 | 9.5 | 4.7 | 8.4 | 11.3 | 117 |
| 12 m | no | 60 | 17 ms | 8.2 | 8.9 | 9.7 | 9.9 | 7.6 | 9.8 | 10.3 | 121 |
| 50 m | yes | 60 | 17 ms | 8.1 | 8.5 | 9.3 | 9.5 | 4.7 | 6.8 | 7.0 | 118 |
| 50 m | no | 60 | 17 ms | 8.2 | 8.7 | 9.5 | 9.9 | 6.8 | 9.8 | 10.4 | 121 |
| 120 m | yes | 60 | 17 ms | 7.9 | 8.5 | 9.1 | 9.4 | 4.5 | 7.8 | 8.6 | 117 |
| 120 m | no | 60 | 17 ms | 8.1 | 8.7 | 9.5 | 10 | 5.7 | 7.4 | 7.8 | 122 |
| always full | yes | 60 | 17 ms | 8.1 | 8.7 | 9.2 | 9.6 | 5.1 | 7.3 | 8.4 | 120 |
| always full | no | 60 | 17 ms | 8.2 | 8.7 | 9.5 | 9.8 | 5.0 | 11.3 | 12.5 | 118 |

**Standing, plaza**

| Full parts to | Smoothed | fps | Worst frame | Work median | p95 | p99 | Worst | Chip median | p95 | p99 | Free fps |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 12 m | yes | 60 | 17 ms | 7.4 | 7.7 | 8.6 | 8.6 | 5.6 | 6.9 | 7.1 | 132 |
| 12 m | no | 60 | 17 ms | 7.3 | 8 | 8.5 | 8.5 | 6.0 | 10.8 | 11.2 | 138 |
| 50 m | yes | 60 | 17 ms | 7.4 | 7.8 | 8.4 | 8.7 | 5.8 | 7.2 | 7.5 | 133 |
| 50 m | no | 60 | 17 ms | 7.4 | 8 | 8.4 | 8.7 | 5.6 | 10.2 | 12.4 | 136 |
| 120 m | yes | 60 | 17 ms | 7.2 | 7.9 | 8.4 | 8.6 | 5.3 | 8.5 | 9.2 | 131 |
| 120 m | no | 60 | 17 ms | 7.1 | 7.9 | 8.4 | 8.5 | 4.6 | 8.8 | 9.1 | 138 |
| always full | yes | 60 | 17 ms | 7.2 | 7.9 | 8.3 | 8.5 | 4.6 | 8.8 | 10.0 | 137 |
| always full | no | 60 | 17 ms | 7.4 | 7.9 | 8.5 | 8.5 | 5.4 | 9.9 | 12.2 | 133 |

**Riding**

| Full parts to | Smoothed | fps | Worst frame | Work median | p95 | p99 | Worst | Chip median | p95 | p99 | Free fps |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 12 m | yes | 60 | 33 ms | 9.8 | 10.5 | 14.2 | 35.3 | 8.0 | 10.5 | 12.1 | 97 |
| 12 m | no | 60 | 33 ms | 9.9 | 10.6 | 14.3 | 37.5 | 8.4 | 11.3 | 12.2 | 100 |
| 50 m | yes | 60 | 33 ms | 9.9 | 10.5 | 14.2 | 34.5 | 8.3 | 10.1 | 12.1 | 97 |
| 50 m | no | 60 | 33 ms | 9.8 | 10.4 | 14 | 38.2 | 7.7 | 11.5 | 12.5 | 99 |
| 120 m | yes | 60 | 33 ms | 9.8 | 10.4 | 14.2 | 36.2 | 8.4 | 11.9 | 12.8 | 97 |
| 120 m | no | 60 | 33 ms | 9.9 | 10.7 | 14.4 | 34.7 | 8.6 | 12.0 | 12.8 | 99 |
| always full | yes | 60 | 33 ms | 9.8 | 10.4 | 14 | 38.3 | 8.7 | 11.8 | 13.0 | 98 |
| always full | no | 60 | 33 ms | 9.8 | 10.4 | 13.9 | 34.5 | 7.9 | 9.7 | 10.2 | 98 |

**Memory of the graphics process**, counted by the system, MB

| Full parts to | Smoothed | Not smoothed | Difference |
|---|---|---|---|
| 12 m | 2652 | 2285 | 367 |
| 50 m | 2603 | 2285 | 318 |
| 120 m | 2605 | 2288 | 317 |
| always full | 2621 | 2297 | 324 |

Standing in Jerusalén is in `detail-webgpu.json`.

- **The distance of house details makes no difference that can be measured here.** Work, chip time and free rate stay within the noise from 12 m to always full. Triangles rise (see CORE_43), and this chip does not notice.
- **Smoothing costs memory more than time.** The free rate is 1 to 5 % higher without it at 12, 50 and 120 m, and 1 to 3 % lower without it at "full", so the difference is small and not certain. The system counts about 330 MB more for the graphics process with it. The game itself asks for 228 MB more. CORE_43 had calculated 44 bytes per pixel, which is 228 MB for this window.
- **166 MB of smoothing remain with `?edges=off`.** The canvas itself is still made with four samples (`antialias` in `src/renderer.ts`), although the city is drawn into a texture and then copied. This looks like waste. A new idea, not in any card.
- Phone: frames per second, heat, reloads: **not measured**.

## Causes, ranked

Times on WebGPU unless marked. "Limit" is the most that can be won, not a promise.

### In every frame

| # | Cause | Share | Confidence | Card | What fits | Limit per frame |
|---|---|---|---|---|---|---|
| 1 | Search for the nearest obstacle, for every person | 2.1 ms, 21 to 29 % of the work, 40 % of the allocation | High | ENG_06 | Better algorithm in TypeScript: a grid. No worker, no WASM | 2.1 ms |
| 2 | The other work of 271 people, 242 of them too far away to be seen | 3.2 ms, 31 to 42 % | High for the cost, medium for the gain | New: move far people more rarely | Better algorithm in TypeScript | 4.3 ms together with 1, measured by leaving people still |
| 3 | Shadow layers drawn again while moving | 2 ms in the plaza, 0.9 in Jerusalén | High | New: draw the far layers every few frames on computers, as phones do | Better algorithm, less work for the chip | 1.6 ms of work and about 4 ms of the chip while riding |
| 4 | Collision of the bicycle | 0.6 ms while riding, 6 % | High | ENG_06 | The same grid | 0.6 ms |
| 5 | Water of the fountain | 0.2 ms, 2 % | High | ENG_14 only as a trial | The chip could do it | 0.2 ms |
| 6 | Garbage collection | 0.1 ms, 1 % | High | Falls with 1 and 2 | | 0.1 ms |

### At the start

| # | Cause | Share | Confidence | Card | What fits | Limit |
|---|---|---|---|---|---|---|
| 1 | Building the streets | 3.0 s, 48 % of the time to first control | High | First ENG_06 for the searches, then ENG_08 (needs ENG_02) | Better search in `chili/layout.ts` and `bolivar/net.ts` first (0.77 s in two functions). Then offline preparation, or a worker for shapes | 3.0 s |
| 2 | Writing shader text | 1.65 s before first control, 26 %; 2.0 s in total | High | New: fewer different materials, simpler graphs | Offline or simpler materials. A worker does not fit: Three needs the live scene | 1.65 s |
| 3 | The Cathedral | 0.63 s, 10 % | High | ENG_08 or offline shapes; ENG_07 for smaller ones | Offline preparation | 0.63 s |
| 4 | Waiting for shader programs, WebGL 2 only | 0.7 s before first control, 10 % | High | CORE_42 | Ask later, in parallel | 0.7 s |
| 5 | People after first control | 0.6 s | High | ENG_06 and CORE_42 | Grid, bodies made in steps | 0.6 s, not of first control |
| 6 | Water and rain | 0.24 s | High | ENG_08 | Offline | 0.24 s |

### Pauses and memory

| Cause | Size | Confidence | Card | Fits | Limit |
|---|---|---|---|---|---|
| Two pictures of the residents, handed over in one frame | 90 ms of 168 on WebGPU, 156 of 273 on WebGL 2 | High | CORE_42 | Offline: compressed pictures. Or decode away from the main thread | 90 and 156 ms |
| Shader text, programs and bodies in the same second | 75 ms on WebGPU; 110 to 338 ms per frame on WebGL 2 with unknown shaders; up to 1.65 s seen on WebGPU | High for what was profiled, low for the 1.65 s | CORE_42 | Prepare earlier, in small steps | The rest of the pause |
| Driver finishes shaders at their first draw | 100 to 345 ms, 2 to 3 times per lap, WebGL 2 | High | CORE_42, or a new card | Draw each new material once, small and early | The whole pause |
| Smoothing of the canvas | 166 MB | Medium: seen in the requests, not tried | New | One setting | 166 MB |

What this means for the cards: **ENG_06** first. It needs `src/pedestrians.ts` in its `Writes`, because the hot search lives there and not in `src/traversal.ts`. **ENG_02 and ENG_08** have a real job: the streets. **ENG_03** (WASM) has none yet: the slow functions search too much, and a better search beats faster arithmetic. **ENG_07** cannot win frame time on this laptop, only memory and perhaps phones. **ENG_14**: rain was not measured here, and dry water is only 0.2 ms.

## Proposed budgets

For this laptop at high quality, main thread, median. 60 fps allows 16.7 ms. The aim is 7 ms, so that a phone three times slower could still hold 30 fps. "Three times" is an assumption until a phone is measured.

| ms per frame | Now, walking in the plaza | Budget |
|---|---|---|
| People | 5.4 | 2.5 |
| Drawing | 4.2 | 3.0, of it shadows 1.0 |
| Player and collision | 0.1, riding 0.7 | 0.4 |
| Water and rain | 0.2 | 0.3 |
| Pigeons, traffic, sound, street memory | 0.1 | 0.3 |
| Garbage collection | 0.1 | 0.1 |
| Spare for new things | | 0.4 |
| **All** | **9.9** | **7.0**, p99 12 |
| Graphics chip | 5.9 | 8, p99 12 |
| Allocation | 10 MB | 2 MB |

| Start-up on this laptop, ms | Now | Budget |
|---|---|---|
| Load | 180 | 200 |
| Build the city | 4000 | 2000 |
| Materials and first draw | 2070 | 1300 |
| **First control** | **6260** | **3500** on WebGPU, 4000 on WebGL 2 |
| Residents ready | 7457 | 4500 |
| Longest frame in the first two seconds of walking | 168 to 273 | 100 |

## Start-up and scene cost, for MOD_01

| Plaza de Armas, high quality, laptop, headless | WebGPU | WebGL 2 |
|---|---|---|
| First control | 6.3 s | 7.0 s |
| Residents ready | 7.5 s | 8.6 s |
| Work per frame, standing / walking | 7.6 / 9.9 ms | 7.3 / 9.7 ms |
| Graphics chip per frame, standing / walking | 4.4 / 5.9 ms | not measured |
| Draws, standing / walking | 134 / 522 | 137 / 522 |
| Triangles, standing / walking | 2.1 / 8.6 M | 2.1 / 8.6 M |
| Shapes in the scene / on the chip | 257 / 127 MB | 253 / 123 MB |
| Textures and picture buffers | 831 MB | 686 MB |

## Not measured

- Any phone. Real screens: all runs are headless.
- A start with an empty store of shaders, and the download over a real network.
- Low and medium quality, except the lap.
- Rain and night, so ENG_14 has no number for rain.
- The first step with the old Cathedral and with the settings of `gen_34`, as a series.
- Chip time on WebGL 2.
- Repeats of the frame scenes, memory and CORE_44 cells: one pass each.

## Repeat it

```sh
D=qa-output/ENG_01/dist
node tools/engine/profile/build.mjs $D
node tools/engine/profile/start.mjs $D            # add webgl, dev
node tools/engine/profile/step.mjs $D             # add webgl, plain
node tools/engine/profile/frames.mjs $D rounds=1  # add webgl
node tools/engine/profile/memory.mjs $D rounds=1
node tools/engine/profile/clearance.mjs $D
node tools/engine/profile/detail.mjs $D rounds=1  # add whatif cases=3
node tools/engine/profile/lap.mjs 8 before=qa-output/ENG_01/dist-old now=$D legs=0-10
```

`before` is a build of `git archive 14abcfa` made with `build.mjs DIST ROOT`. For traces of long frames add `trace` to the lap, or run `driver.mjs`, which samples the graphics process. Results and traces go to `qa-output/ENG_01/results`, which git ignores. The files beside this page are shortened copies. Older runs counted pictures as programs; the copies are corrected.
