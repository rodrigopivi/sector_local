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

- [ ] On phones the middle and far shadow maps are drawn only when needed. No shadow is missing in view, and the player's own shadow never lags.
- [ ] Phones draw about twice as many pixels in each direction. Graphics memory is measured, because the phone may already have closed the page for lack of it.
- [ ] When the phone loses its graphics device the player gets a message with a way to reload, and loading needs less memory. In the owner's test the device was lost in 2 of 4 WebGPU starts and the picture froze.
- [ ] The game stays playable while people and streets arrive. It ran at 4 to 8 fps until the crowd was complete.
- [ ] The desktop picture and frame times are unchanged.
- [ ] The owner repeats the phone test and accepts the picture.

## Evidence and handoff

Pending.
