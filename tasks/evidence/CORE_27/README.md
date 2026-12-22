# CORE_27 evidence — kept distant shadows and a sharper phone picture

2026-12-22. Everything here applies to devices with a coarse pointer. Laptop results come from headless Chrome on a Mac posing as an iPhone 14. They are not phone results. The owner's phone results have their own section.

## What changed

- `src/shadowHold.ts`: the nearest of the three sun shadow maps is drawn in every frame in which the camera moves. The middle and far ones are kept until the view leaves the box they were drawn for, or for 8 and 30 moving frames at most. When the camera stops, they catch up one a frame.
- Phones draw two pixels per CSS pixel instead of one, on every quality tier. The resolution setting still lowers it.
- Phones no longer smooth the edges of the canvas itself. The city is drawn to a texture without it and copied, so it cost 33 MB for nothing.

On other devices the same maps are drawn in the same frames as before, with the same pixels.

## Kept against redrawn

`compare.mjs … pictures` takes 12 moments at each of three places while the camera walks and turns, then draws every shadow map again for the same moment.

| Place | Pixels off by more than 24 of 255, worst, WebGPU | WebGL 2 |
|---|---|---|
| Plaza | 0.171% | 0.172% |
| Corner | 0.001% | 0.001% |
| Mercaderes | 0% | 0% |

The first version of this check compared nothing, because Three draws a shadow map once per animation frame. It now steps the frame counter and counts the maps drawn.

## Time and memory

`compare.mjs … cost`, WebGPU, processor slowed four times, eight seconds a place. Milliseconds in `lighting.render`. Last of three runs each. The runs before it gave the same picture, though the very first old run was slower (32 to 36 ms).

| Place | Before, 750×340 | After, 1500×680 |
|---|---|---|
| Plaza | 26.0 median, 31.1 p95 | 12.4, 21.4 |
| Corner | 26.1, 32.1 | 12.0, 22.0 |
| Mercaderes | 24.4, 37.1 | 11.5, 24.0 |

Graphics memory, estimated from the sizes of textures and buffers: about 587 MB before, 627 MB with the sharper picture, 591 MB without canvas smoothing. The last figure was taken after 8 s in the plaza, the others along the three places, so they are not strictly alike.

## The owner's iPhone 14

`iphone14.jsonl`, same phone, browser and test as CORE_25. Frames per second.

| Run | Before, 729×328 | After, 1458×656 |
|---|---|---|
| 1, limit 30: still, turning, moving | 30.0, 23.4, 24.9 | 27.0, 29.9, 28.9 |
| 1, 95th percentile frame, turning and moving | 78, 75 ms | 40, 45 ms |
| 3, WebGL 2, limit 60 | 21.8, 19.6, 19.1 | 24.5, 25.3, 23.6 |
| 4, limit 60, resolution 60%: 437×196 before, 874×393 after | 41.6, 25.8, 24.9 | 39.4, 46.4, 43.0 |

Run 2 and most of the play part do not count. In both the phone lost its graphics device, 32.5 s and 42.1 s after the page opened, as the crowd was completed. The frames counted afterwards drew nothing.

**Lost device.** `lost.mjs` destroys the device on the laptop. The picture freezes for good, there is no message, and the frame loop goes on at 30 fps. Three r180 ignores every render after the loss, so the note from CORE_26 never appears. It happened in 1 of 7 WebGPU starts before this change and in 2 of 4 after it. The cause is not known. The numbers are too small to say whether the sharper picture makes it more frequent, but that is possible.

**The first seconds.** Between the first picture and the complete crowd the phone still runs at 4 to 8 fps, as before. Script in a frame takes 12 to 16 ms there, and the GPU answers after about 100 ms. Four times fewer pixels did not help in run 4. That points to work outside the frame script, such as preparing pipelines, but it is not proven. In run 1 play began only after 74 s, against 17 to 19 s in the other WebGPU runs. The cause is unknown.

## Less memory, a message, and a smoother start

After the phone test above. The owner's second phone test follows below.

- **Message.** `whenLost` in `src/renderer.ts` shows a note with a reload button when the device is lost. `lost.mjs` confirms it on the laptop. Nothing resumes without the reload.
- **People.** 130 residents were built on the main thread during play. Each now leaves out the vertices hidden by clothes (20%) and packs normals, texture coordinates, joints and weights. Together they take 93 MB of ordinary memory instead of 164. A build takes about 5 ms instead of 12 on the laptop. Every drawn corner of six residents has the same position, colour and joints. Normals and coordinates differ by less than 0.00002.
- **Arrival.** On phones the nearest people come first, and the game gets as much time as each batch took. Other devices keep the fixed order, because captures must repeat exactly. A first version changed it everywhere, and `tests/capture.test.mjs` caught it.
- **Streets.** On phones their draws are prepared after the crowd is complete, one every 300 ms.
- **Sky.** Phones use the reflection sky at half size. Three keeps two blurred copies, so this saves about 69 MB.
- **Ground heights.** A box test before each outline makes a height four times faster (6.4 to 1.6 µs) on all devices. 1,303,362 points give the same height. The residents of GEN_53 ask for thousands when they choose a way.

`arrival.mjs`, processor slowed four times, last two of five alternating runs:

| | Kept shadows only | With these changes |
|---|---|---|
| First picture to complete crowd | 13.6, 14.0 s | 6.1, 6.0 s |
| Frames per second meanwhile | 17.0, 17.1 | 24.6, 24.7 |
| Frames over 100 ms meanwhile | 18, 19 | 4, 3 |
| Graphics memory then | 595 MB | 433 MB, with streets still to come |
| Graphics memory after a tour of three places | 602 MB | 511 MB |

Frame times in the tour are like those of the kept shadows alone, except for the plaza (15.7 against 13.4 ms, one run), where streets are still being prepared.

**An older fault found.** The first frame that shows a new material is drawn without any shadow. It happens two or three times in the first second, in the original build as well. It was not fixed here. When it falls into `compare.mjs`, about 25% of the pixels of that moment differ.

## The owner's second phone test

`iphone14-second.jsonl`, same phone, build `c936c5c`, 2026-12-22. No WebGPU run lost its graphics device, in four starts and three minutes of runs plus 50 s of play. That is too little to call it cured.

| | First measurement | Kept shadows | This build |
|---|---|---|---|
| Frames per second until the crowd is complete, WebGPU | 6 to 8 | 4 to 8 | 18 to 33 |
| Seconds from play to complete crowd | 18 to 22 | 15 to 34 | 3 to 8 |
| Run 1, limit 30: still, turning, moving | 30.0, 23.4, 24.9 | 27.0, 29.9, 28.9 | 26.6, 29.5, 29.9 |
| Graphics memory at the end of run 1 | 619 MB | 600 MB | 438 MB |

Play begins after 14 to 19 s, as before. Phones went to sleep in run 3 for 36 s and the game went on afterwards.

The owner found it much better in every way and accepted it. They also saw short freezes, slow stretches in play, and a movement control that stopped answering at the end. In play the ten-second averages were 18 to 26 fps, with one frame of 2.8 s near the start of Mercaderes. Run 4 came after several minutes of use and was slower than run 2 although it drew fewer pixels. Heat may be the reason, but it was not measured. These points are left to later cards.

## Tests

- Without a browser: 856 tests, 849 pass, 7 skipped.
- With a browser: 58 of 61 in the last full run. The riding test on WebGL 2 failed on time per frame, then passed twice alone. It also failed once in two runs on main. The two debug menu tests counted geometry while people were arriving. They failed 6 of 10 times on main and 10 of 10 here. The test now retries that count, and passes 12 of 12.
- `tests/gen_07.test.mjs` pins the bytes of five residents. They were pinned anew for the packed format.

First part, before the phone test:

- `tests/core_27.test.mjs`: 6 pass. One turns the camera at about 60° a second for 300 frames and checks that every kept map covers the view. The maps are drawn 300, 50 and 39 times instead of 300 each.
- Browser tests with two files at a time: 59 of 61. The two failures were in riding on WebGL 2 (a frame interval, passed twice alone) and in the debug menu (geometry count).
- The debug menu test also failed in one of five runs on main without this change. Three residents who arrive late (GEN_53) can change its count while it measures. It is not fixed here.

## Limits

- Shadows of cars beyond the nearest layer can lag by up to 30 moving frames.
- Heat was not measured. Memory on the phone is an estimate from sizes. The session with kept shadows alone holds no walk, because the owner ended the play part early.
- The desktop was checked by the browser tests and by reading the code path, not by a new timing run.
