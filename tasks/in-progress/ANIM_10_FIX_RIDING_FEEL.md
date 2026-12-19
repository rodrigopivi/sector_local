# ANIM_10 — Riding pace, pedalling direction and body motion

Milestone: A3
Depends on: CORE_13
Priority: required
Owner: iris
Writes: src/riding.ts, src/protagonist.ts, src/rideControl.ts, tests/riding.test.mjs, tests/riding.integration.test.mjs, tasks/evidence/ANIM_10
Blocked by: none

## Outcome

Fixes from the owner's play test of CORE_13:

- **Pace:** riding felt very slow. The VEH_01 walkway limit (3.6 m/s) applied to all paving, which covers almost the whole plaza, and sprint was capped there too. The player now rides at the cruise and sprint targets (17 and 26 km/h).
- **Pedalling:** the feet circled backwards while the cranks turned forwards. The rider's pedal targets must follow the model's crank rotation exactly.
- **Body motion:** make the ride look natural:
  - the pelvis and torso respond to the pedal stroke;
  - the arms flex with the steering;
  - the rider sways when standing;
  - the motion still respects reduced motion.

Not in scope: `src/walk.ts`, which ENV_55 holds, and the VEH_01 physics constants.

## Acceptance

- [ ] Each foot stays on its model pedal (from `bicycleModel.poseMatrices`) within 1 cm through full crank turns at 30 and 60 Hz, and rotates in the same direction.
- [ ] Ridden cruise and sprint reach 17 and 26 km/h on plaza paving in the browser.
- [ ] Clip checks still pass, and reduced motion stays calm.

## Evidence and handoff

Pending
