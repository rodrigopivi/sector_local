# VEH_02 — Free the lamp-parked bicycles: evidence

QA_21's scripted rides found two bugs. Both are fixed here.

## 1. Bicycles parked against lamps could not be ridden away

A lamp's collider is a 0.98 m square, and `onLamp` (ART_20) parks the bicycle 0.38 m from the post. The rear contact disc therefore starts with its centre inside the lamp box.
- `push()` returned infinite depth with no normal.
- `place()` gave up stepping out.
- Every move then stopped as `wall`.

The bicycles affected:
- `plaza-north-lamp`, `plaza-west-lamp` and `plaza-south-lamp` were stuck whatever the rider did.
- `sf-aisle-lamp` escaped only by backing up.

The fix has two parts.
- **`src/vehicles/bicycle.ts`:** a contact whose centre is inside a box is pushed out through the box's shallowest face. `place()` then steps the bicycle clear, 0.41 m for the main-plaza lamps and 0.105 m in San Francisco.
- **`src/rideControl.ts`:** the bicycle model and the rider roll from the parked spot to the freed spot through the 0.8 s mount clip, so nothing jumps.

## 2. The parked copy of a ridden bicycle stayed drawn (since CORE_13)

`parkedMesh()` looked up `userData.ranges?.[id]`, but `parkedBicyclesMesh` stores the ranges in a `Map`. The lookup never matched, so riding off left a second bicycle at home. It now uses `ranges.has(id)`.

## Tests

`tests/bicycle.test.mjs` has 3 new tests:
- a contact that starts inside a post is pushed out sideways through the nearest face, and the bicycle rides away;
- every parked bicycle rides at least 2 m from its spot;
- getting on hides the parked copy, the lamp bicycle steps more than 0.3 m clear, and the model moves less than 3 cm per frame. This test fails with the old lookup.

`tests/bicycleModel.test.mjs` (ART_20) asserted "stays put when mounted" (< 0.2 m) for every bicycle. That held for the lamp bicycles only because they were wedged in the post. Lamp bicycles may now step up to 0.45 m, and must end farther from the post.

## Browser check

`lamp.mjs`, headless SwiftShader, on WebGPU and WebGL 2: each lamp bicycle is mounted from its open side and ridden off. Results are in the table below and logged in `lamp-gpu.txt` and `lamp-gl.txt`. Mount stills are in `gpu-*-mount.jpg` and `gl-*-mount.jpg`; only one bicycle shows, rolling out from the post.

| Bicycle | Freed | Distance from spot after 3 s |
| --- | --- | --- |
| plaza-north-lamp | 0.41 m | 3.4–3.65 m |
| plaza-west-lamp | 0.41 m | 3.6 m |
| plaza-south-lamp | 0.41 m | 3.6 m |
| sf-aisle-lamp | 0.11 m | 3.8–3.9 m |

There were no page errors.

## Full suite

523/524 after the build (`npm-test-serial.txt`), with `main` and ENV_55 merged in.

The one failure was `debug menu … on default renderer`, which timed out waiting for 20 perf frames on headless WebGPU. That test doesn't touch bicycles, and it passed when rerun alone (recorded at the end of the file).
