# VEH_04 — Visible steering and quick reverse

Milestone: A3
Depends on: VEH_03
Priority: required
Owner: iris
Writes: src/vehicles/bicycle.ts, src/vehicles/types.ts, src/riding.ts, src/rideControl.ts, src/walk.ts, src/debug/hooks.ts, tests/bicycle.test.mjs, tests/riding.test.mjs, tests/riding.integration.test.mjs, tasks/evidence/VEH_04
Blocked by: none

## Outcome

From the owner's third play test.

**"The front wheel never turns."** The physics steers about 5° at 29 km/h, which is right for a real bicycle (the lean does the turning) but invisible from the chase camera.
- The model and the rider's hands should follow a visual handlebar angle instead:
  - it follows the A/D input, about 15° at speed and the full 34° at walking pace;
  - it eases in and out.
- The physical steer and turn radius stay as they are.

**Backwards to forwards is slow.** Pressing W while the bicycle is walked backwards applied no force, so it rolled back until rolling resistance stopped it.
- W should stop the backward roll at once and pedal off.
- S should switch to walking backwards sooner once stopped.

## Acceptance

- [x] Holding A or D turns the front wheel and bars visibly (at least 12° at cruise), and the hands stay on the grips.
- [x] From walking backwards, W moves the bicycle forward within 0.3 s; from forward, S stops it and walks it backwards without a long wait.
- [x] Turn radius and lean are unchanged; the existing ride tests pass.

## Evidence and handoff

Done by Iris on 2026-12-19; merged in 3d58244. See `tasks/evidence/VEH_04/README.md`.

- **Steering:** the new `VehicleState.bars` drives the drawn fork, bars, front wheel, hands, feet and look. It reaches 14.9° at 7.8 m/s in the game, where the physics steers 5.6°, and 34° at a standstill. The physics is unchanged.
- **Reverse:** W while walking back moves the bicycle forward after 0.08 s in the game, thanks to an 8 m/s² foot plant. S starts the walk back after a 0.25 s beat.
- **Debug:** `bikeState()` reports `bars`.
- **Suite:** 530/531. The timed swerve in the keyboard ride test now steers by heading.

Next: QA_21 resumes. The device check is with the owner.
