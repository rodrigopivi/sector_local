# CORE_27 — Keep distant shadows and draw a sharper picture on phones

Milestone: A3
Depends on: CORE_24
Priority: optional
Owner: iris
Writes: src/lighting.ts, src/renderer.ts, src/shadowHold.ts, src/quality.ts, src/residents/model.ts, src/pedestrians.ts, src/fountain.ts, src/traversal.ts, src/cities/arequipa/start.ts, tests/core_27.test.mjs, tests/gen_07.test.mjs, tests/debug.test.mjs, tasks/evidence/CORE_27
Blocked by: none

## Outcome

On the owner's iPhone 14 the game runs at 13 to 30 fps in play and looks blurred. All three sun shadow maps are drawn again in every frame in which the camera moves, which is about three quarters of the drawing work. The phone draws 729×328 pixels on a screen of 2532×1170. On 2026-12-22 the owner agreed to a steady 30 fps with about twice the sharpness in each direction, and to distant shadows that update slightly late.

## Acceptance

- [x] On phones the middle and far shadow maps are drawn only when needed. No shadow is missing in view, and the player's own shadow never lags.
- [x] Phones draw about twice as many pixels in each direction. Graphics memory is measured, because the phone may already have closed the page for lack of it.
- [x] When the phone loses its graphics device the player gets a message with a way to reload, and loading needs less memory. In the owner's test the device was lost in 2 of 4 WebGPU starts and the picture froze.
- [x] The game stays playable while people and streets arrive. It ran at 4 to 8 fps until the crowd was complete.
- [x] The desktop picture is unchanged and its browser tests pass. Its frame times were not measured separately.
- [x] The owner repeats the phone test and accepts the picture.

## Evidence and handoff

2026-12-22 • df688c3, integrated at 0525e43. [Evidence](../evidence/CORE_27/README.md). On the owner's iPhone 14 the game now moves at about 30 fps with four times the pixels. The crowd arrives in 3 to 8 s at 18 to 33 fps instead of 18 to 22 s at 6 to 8 fps, and graphics memory falls from about 620 to 440 MB in the same run. No start lost the graphics device, and a loss now shows a note with a reload button. 849 of 856 tests without a browser pass with 7 skipped, and 61 of 61 with one. The owner accepted it. Left to CORE_28 and CORE_29: a movement control that stopped answering, slow stretches in play, and shadows missing for one frame. Heat was not measured.
