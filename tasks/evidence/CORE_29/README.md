# CORE_29 evidence — smoother play on phones

2026-12-22. Everything here was measured in headless Chrome on a Mac posing as an iPhone 14, with the processor slowed four times where times are given. The owner's phone test follows at the end.

## What the long frames did

`play.mjs` walks the real player from the plaza through Mercaderes and back. The two longest frames came where the street and its furniture appear: 16 and 28 materials were built in one frame, most of them for shadows. The first is at [9, -46], close to where the owner's phone stopped for 2.8 s. The preparation of the streets does not cover these objects.

`src/gradualDraws.ts` now builds new objects for about 8 ms a frame on phones, at least one each time, and draws each when the driver has finished it. A shadow layer that lacks an object is drawn again in the next frame. Desktop still draws everything at once.

## Work done for nothing

All shadow casters of a layer share one material. Leaves turn its alpha test on and off, and every switch counted as a new version. Three r180 then compared about 120 casters from scratch in each moving frame. The switch no longer counts, on any device.

## Frames without shadows

Three r180 empties a shared list, the borders between the shadow layers, whenever a new material is built, and fills it one frame later. `blink.mjs` found such frames in the first six seconds before the fix and none after it, on any device type since the code is shared.

## Results

| `play.mjs`, 38 s of walking | Before | After, two runs |
|---|---|---|
| Longest frame | 595 and 717 ms | 131 and 132 ms |
| Frames over 250 ms | 3 and 2 | 0 and 0 |
| Frames over 100 ms | 4 and 8 | 5 and 4 |
| Frames over 50 ms | 32 and 36 | 50 and 52 |
| Drawing, median and 95th percentile | 16 to 17, 27 to 28 ms | 12 to 13, 19 to 20 ms |
| Frames per second, limit 30 | 28.6 and 28.4 | 28.9 and 28.9 |

The second run before the change also recorded a processor profile, which adds some load. The work of a long frame is spread out, so there are more frames a little over 50 ms. The remaining long ones each prepare one arcade of the plaza, about 75 ms that cannot be split.

`complete.mjs` stops at four places in both streets, on WebGPU and WebGL 2, and compares an ordinary frame with one drawn anew in full: 0 % of the pixels differ. Hiding the street furniture changes up to 2.95 %, so the comparison would notice a missing object in three of the four places.

Nothing here makes the work of the graphics processor smaller.

The whole suite passes: 864 of 871 tests without a browser with 7 skipped, and 61 of 61 with one.

## The owner's phone test

`iphone14.jsonl`, iPhone 14, build of e967530 with CORE_28, 2026-12-22. The routes of the two play sessions differ, and this one went further into the streets.

| Free play, limit 30 | CORE_27 | This build |
|---|---|---|
| Frames per second, about ten seconds each | 18 to 26 | 19 to 30, seven of ten at 26 or more |
| Longest frame | 2839 ms | 467 ms |
| Frame time, 95th percentile | 64 to 220 ms | 34 to 143 ms |
| Drawing, median | 21 to 25 ms | 8 to 26 ms |

Moving in run 2, limit 60, went from 45 to 49 frames per second, and in run 3 on WebGL 2 from 24 to 28. No graphics device was lost.

The owner tried to break the movement control and could not, saw no freezes, found the phone not too warm, and accepted the result.

The target of no frame over 250 ms was missed twice in play: 467 ms near [90, -61] and 293 ms near [-14, -5]. The slowest stretches were 19 frames per second near [90, -61] and 23 on the way back near [137, -64]. Graphics memory grew to 568 MB in the streets.
