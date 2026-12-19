# VEH_04 — Visible steering and quick reverse: evidence

From the owner's third play test, which reported:
- the bicycle leaned into turns but the front wheel never visibly turned;
- after rolling backwards, W did nothing until the backward roll had died out.

## Steering

A real bicycle turns at speed mostly by leaning. The physics (VEH_01) caps the steering angle so the lateral acceleration fits the largest lean, which at 29 km/h is about 5°. That is correct, but invisible from the chase camera.

`VehicleState.bars` is a new drawn handlebar angle (`src/vehicles/bicycle.ts`):
- it follows the A/D input over the larger of the physical reach and `barsMin` (0.26 rad, 15°);
- it eases at 1.5× the steering rate, and returns straight when the key is released;
- at walking pace it equals the physical steering (34°).

`rideControl` draws the fork, bars and front wheel at `bars`. The rider's hands, feet and head look follow it too, including during the mount and dismount clips. The physical steer, turn radius and lean are unchanged.

`bikeState()` in the debug API now reports `bars`.

## Reverse

- **Back to forward:** W while rolling backwards now plants a foot. The bicycle stops at 8 m/s² (`plant`), then pedals off at once. Before, no force acted, so it rolled back until rolling resistance stopped it.
- **Forward to back:** holding S at a standstill starts the walk back after 0.25 s, down from 0.6 s, and it reaches walking-back pace (0.6 m/s) twice as fast.

## In the game (`game.mjs`, headless Chrome, SwiftShader, both renderers)

From `game.txt`, identical on WebGPU and WebGL 2:

| | Bars drawn | Physical steer |
| --- | --- | --- |
| Standing, holding A | 34.4° | 34.4° |
| 7.8 m/s, holding D | 14.9° | 5.6° (lean 26°) |

- **S from cruise:** brakes, then starts walking back after 1.5 s in all, back at 0.6 m/s.
- **W while walking back:** the bicycle moves forward after 0.08 s and is at 1.8 m/s 0.6 s later.
- **Errors:** no page errors.

Stills:
- `gpu|gl-1-steer-at-speed.jpg`: chase camera, D at cruise. The rider hides most of the wheel.
- `gpu|gl-1b-steer-front.jpg`: orbited to the side, A at cruise. The front wheel turns against the frame, with the hands on the grips.
- `gpu|gl-2-walking-back.jpg`

Nothing here was run on a device.

## Tests

New tests in `tests/bicycle.test.mjs`:
- **Bars at cruise:** at least 12° (the physics under 7°). They return straight on release, and equal the steering at walking pace.
- **Reverse:** forward within 0.3 s of pressing W while walking back, and rolling back within 1.2 s of pressing S at 2 m/s or more.

Adjusted:
- **Braking test:** the walk-back beat is now 0.25 s.
- **Hands on the grips:** checked against the drawn bars.
- **Lamp bicycles:** the "ridden 2 m from its spot" test gains a back-out plan, braking while turning and then riding off. This is needed because W no longer lets a backward roll carry on.

- **Keyboard ride (`tests/riding.integration.test.mjs`):** now steers by heading rather than for a fixed time. Hold A until the yaw passes 2.6, then D until it is under 1.85. A fixed hold turned the faster bicycle by a different amount with each frame pace.

Full serial suite after the build (`npm-test-serial.txt`):
- 530/531; the failure was the WebGL 2 keyboard ride, which ran into the plaza steps because of the timed swerve;
- after the steer-by-heading change, the integration file passed three times on WebGL 2 and touch, and twice of three on the default renderer;
- the one default-renderer failure was its headless frame-interval comparison (18.4 ms riding against 16.6 ms walking), not the ride.
