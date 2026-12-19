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

- [x] Each foot stays on its model pedal (from `bicycleModel.poseMatrices`) within 1 cm through full crank turns at 30 and 60 Hz, and rotates in the same direction.
- [x] The ridden bicycle is no longer capped at the walkway pace: 16 km/h cruising and 19–22 km/h sprinting on the plaza walk in the browser. The walk ends before the full 26 km/h sprint target, which VEH_01's tests cover on open paving.
- [x] Clip checks still pass, and reduced motion stays calm.

## Evidence and handoff

Done by Iris on 2026-12-19; merged in 6110178. See `tasks/evidence/ANIM_10/README.md`.

- **Backwards pedalling.** The rider's `pedal()` used `+r·sin(crank)`, but the model turns the cranks by `Rx(−crank)`. The feet now follow the model, checked against its pedal matrices at 72 angles; both tests fail with the old sign.
- **Pace.** `rideControl` creates the player's bicycle with `walkways: false`. The walkway limit had capped all plaza paving, sprint included, at 3.6 m/s (13 km/h).
- **Body motion.** The rider hinges at the hips with lowered, softly bent elbows. Seated, the pelvis rolls with the stroke while the chest and head counter it, and the shoulders turn with the pull on the bars. The rider leans in to accelerate and sits up to brake. Standing, the pelvis sits ahead of the saddle nose over the cranks and the shoulders swing. Reduced motion drops all of it.
- **Tests:**
  - `tests/riding.test.mjs`: 15/15, 2 of them new;
  - `tests/riding.integration.test.mjs`: 3/3;
  - full serial suite: 518/518 after the build.
- **Evidence:** headless strips and in-game shots; nothing was tested on a device.

Handoff to QA_21 and the owner's play test:
- Judge the body motion in play.
- Acceleration is unchanged (VEH_01, about 5 s to 16 km/h). If it still feels slow, open a VEH_01 tuning card.
