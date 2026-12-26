# CORE_57 — Choose the detail of houses before drawing

26 December 2026, one laptop, WebGPU, without a visible window.

**Seen by the owner:** riding near Puente Bolognesi, upper parts of some houses flash. In two of the owner's pictures the corner house at the bridge has its cornice and floor band in one, and not in the other.

**Cause:** each street has a list of the shared pieces of its houses (CORE_40). When a house comes nearer or goes away it shows more or fewer of them, and the list is written again. This happened while Three was drawing the street for the player. Three r180 sends a list at most once in a pass, and the pass for the sun's shadows had just sent the old one. So the chip drew one frame with the new length and the old contents. The last houses of a list lose pieces then, and those of the last street are the two at the bridge.

**Repair:** `chooseParts` writes the lists of all streets in one step before anything of the picture is drawn, shadows included, and only for the camera of the player. The mirror of the wet ground no longer changes the detail.

| One frame, old code | Two frames later |
|---|---|
| ![](flash.jpg) | ![](two-frames-later.jpg) |

At the top left and right the upper storeys are missing for a moment.

## Measured

[ride.mjs](ride.mjs) goes down Bolognesi and over the bridge in four directions and asks, each time the player's camera draws a street, whether the chip has the newest list.

| High quality, 2,679 frames | Before | After |
|---|---:|---:|
| Frames with an old list, dry | 106 | **0** |
| of these, the street at the bridge | 80 | **0** |
| Frames with an old list, rain | not measured on this ride | **0** |
| Work of a frame, dry | 2.4 to 2.8 ms | 2.4 ms |
| Lists written | 213 | 273 |

More lists are written because streets behind the player are kept up to date too. It costs nothing that shows in the work of a frame.

`tests/core_57.test.mjs` holds the rule: lists change only in that step. The tests of CORE_40, CORE_43 and DCC_26 now use the step instead of the drawing of a mesh.

## Limits

- The missing cornice of the owner's picture was not caught in a picture of ours. It is one of these pieces, and its house is at the end of the list.
- An earlier, shorter ride in rain showed no old list with the old code: the mirror happened to send it.
- Houses still change their detail with distance, 120 m at High, 50 at Medium, 30 at Low.
- Not looked at: WebGL 2 in the browser and phones.

## A test that failed once

In the first full run "missions and residents mounted again and again leave nothing in the game, WebGL 2" (ENG_10) found one shape too many after a mission. It failed once more in 23 repeats with the repair, and not in 8 with the old code, so it was looked into before merging.

The test counts all shapes the renderer knows. The game registers some of its own only when they are first drawn. In 24 starts without any mission, one of the 54 shapes, a passer-by of the crowd, had not been registered after 4 seconds in 3 starts: 1 of 12 with the repair and 2 of 12 with the old code. If it comes during the count, the test sees one more. The failing run itself was not caught with names, so this is the likely explanation and not a proven one. The test should wait for these shapes, or count only those of the mission.

The second full run passed: 1,391 passed, 7 skipped, 0 failed.
