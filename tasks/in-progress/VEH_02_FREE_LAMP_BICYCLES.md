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

- [ ] Every parked bicycle can be ridden at least 2 m clear of its spot.
- [ ] Contacts that start inside a box are pushed out along its shallowest face.
- [ ] The rider and the bicycle move to the freed spot without a jump.

## Evidence and handoff

Pending
