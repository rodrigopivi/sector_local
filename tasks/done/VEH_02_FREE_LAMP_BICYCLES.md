# VEH_02 — Free the bicycles parked against lamps

Milestone: A3
Depends on: VEH_01, ANIM_10
Priority: required
Owner: iris
Writes: src/vehicles/bicycle.ts, src/rideControl.ts, tests/bicycle.test.mjs, tests/bicycleModel.test.mjs, tasks/evidence/VEH_02
Blocked by: none

## Outcome

QA_21 found that three of the main-plaza bicycles cannot be ridden away: `plaza-north-lamp`, `plaza-west-lamp` and `plaza-south-lamp`. The San Francisco lamp bicycle barely escapes.

- **Cause:** a lamp's collider is a 0.98 m square, and `onLamp` parks the bicycle 0.38 m from the post, so a tyre contact disc starts with its centre inside the lamp box.
- **Effect:** `push()` reports infinite depth with no normal. `place()` gives up stepping out, and every move then stops as `wall`. A player who gets on is stuck until they get off.

The fix:
- push a contact whose centre is inside a box out through the box's shallowest face;
- on getting on, ease the bicycle and the rider from the parked spot to the freed spot during the mount clip, rather than letting them jump.

Not in scope: where ART_20 parks the bicycles, or the lamp colliders.

## Acceptance

- [x] Every parked bicycle can be ridden at least 2 m clear of its spot.
- [x] Contacts that start inside a box are pushed out along its shallowest face.
- [x] The rider and the bicycle move to the freed spot without a jump.

## Evidence and handoff

Done by Iris on 2026-12-19; merged in 0131774. See `tasks/evidence/VEH_02/README.md`.

- **Physics:** `push()` pushes a contact whose centre is inside a box out through the shallowest face, and `place()` steps the bicycle clear: 0.41 m for the main-plaza lamps, 0.105 m in San Francisco.
- **Mount:** `rideControl` rolls the bicycle and the rider there through the mount clip, under 3 cm per frame.
- **Also fixed:** since CORE_13, the parked copy of a ridden bicycle stayed drawn. `parkedMesh()` indexed a `Map` like an object.
- **Tests:** 3 new in `tests/bicycle.test.mjs`. ART_20's "stays put when mounted" now lets lamp bicycles step clear, away from the post.
- **Browser:** each lamp bicycle rides 3.4–3.9 m off on WebGPU and WebGL 2 (headless).
- **Full suite:** 523/524. One headless WebGPU perf-frame timeout in `debug.test.mjs`, unrelated, passed alone.

Next: QA_21 resumes.
