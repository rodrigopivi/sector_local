# CORE_13 — Bicycle controls, camera and integration

Milestone: A3
Depends on: ANIM_09
Priority: required
Owner: iris
Writes: src/walk.ts, src/input.ts, src/follow.ts, src/main.ts, src/rideControl.ts, src/style.css, src/debug/index.ts, src/debug/hooks.ts, src/debug/README.md, tests/debug.test.mjs, tests/follow.test.mjs, tests/riding.integration.test.mjs, tasks/evidence/CORE_13
Blocked by: none

## Outcome

Controls:
- **Keyboard:** E mounts or dismounts near a bike, with a prompt. W pedals, S brakes, A and D steer, Shift sprints.
- **Touch:** the stick uses the same mapping, plus a brake button.

Camera: when riding, the follow camera uses a longer boom, a lower pitch and speed-based field-of-view easing. It keeps the existing occlusion handling.

Safe dismount: pause, reduced motion and debug teleports dismount the rider safely. Saved progression is untouched.

Debug: a Bici teleport, a speed readout, and `mount()` and `bikeState()` in the debug API.

## Acceptance

- [ ] Keyboard and touch tested in the browser on both renderers.
- [ ] The rider cannot leave the walkable floor or pass through colliders.
- [ ] Frame time stays within the current budget while riding.

## Evidence and handoff

Pending
